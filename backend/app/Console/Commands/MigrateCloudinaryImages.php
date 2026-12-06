<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\SiteImages;
use App\Services\UpdateProfile;
use Illuminate\Console\Command;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class MigrateCloudinaryImages extends Command
{
    protected $signature = 'images:migrate-cloudinary {--apply : Upload and update database references}';

    protected $description = 'Find and move legacy site image records to Cloudinary without removing local files';

    private const DIRECTORIES = [
        'categories' => ['categories'],
        'services' => ['services', 'demo/services'],
        'vendor_services' => ['vendor-offer-images', 'services', 'demo/services'],
        'portfolio_images' => ['portfolio'],
    ];

    private const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

    private array $uploaded = [];

    public function handle(SiteImages $images): int
    {
        $apply = $this->option('apply');
        if ($apply && config('cloudinary.image_driver') !== 'cloudinary') {
            $this->error('Cloudinary must be the active image driver.');

            return self::FAILURE;
        }
        $tables = [...array_keys(self::DIRECTORIES), 'users'];
        $report = [];
        foreach ($tables as $table) {
            $field = $table === 'users' ? 'profile_image' : 'image';
            $columns = $table === 'users' ? ['id', 'role', $field] : ['id', $field];
            $counts = ['local' => 0, 'moved' => 0, 'remote' => 0, 'missing' => 0, 'failed' => 0];
            foreach (DB::table($table)->select($columns)->whereNotNull($field)->where($field, '!=', '')->lazyById(100, 'id') as $row) {
                $old = $row->{$field};
                if (str_starts_with($old, 'cloudinary:') || filter_var($old, FILTER_VALIDATE_URL)) {
                    $counts['remote']++;

                    continue;
                }

                $source = $table === 'users'
                    ? $this->profileSource((new User)->forceFill((array) $row), $images)
                    : $this->siteSource($table, $old, $images);
                if (! $source) {
                    $counts['missing']++;
                    $this->warn($table.' #'.$row->id.': local image unavailable; reference kept.');

                    continue;
                }
                $counts['local']++;
                if (! $apply) {
                    continue;
                }

                try {
                    [$path, $directory, $authenticated] = $source;
                    $ref = $this->upload($images, $path, $directory, $authenticated, (int) $row->id);
                    if (DB::table($table)->where('id', $row->id)->where($field, $old)->update([$field => $ref]) !== 1) {
                        throw new RuntimeException('The image was updated by another request.');
                    }
                    $counts['moved']++;
                } catch (Throwable $failure) {
                    $counts['failed']++;
                    $this->error($table.' #'.$row->id.': could not verify or update the image; reference kept ('.class_basename($failure).').');
                }
            }
            $report[$table] = $counts;
        }

        $this->table(['Records', 'Local found', 'Moved', 'Already remote', 'Missing', 'Failed'],
            array_map(fn ($table, $counts) => [$table, ...array_values($counts)], array_keys($report), $report));

        return collect($report)->sum(fn ($counts) => $counts['missing'] + $counts['failed']) > 0 ? self::FAILURE : self::SUCCESS;
    }

    private function siteSource(string $table, string $image, SiteImages $images): ?array
    {
        $disk = Storage::disk('public');
        $target = $table === 'portfolio_images' ? 'migrated-portfolio' : 'migrated-catalog';
        foreach (self::DIRECTORIES[$table] as $directory) {
            if (($path = $images->localPath($image, $directory)) && $disk->fileExists($path)) {
                return [$disk->path($path), $target, false];
            }
        }

        $path = ltrim($image, '/');
        if ($table === 'categories') {
            $path = match ($path) {
                'assets/demo/directory/category-plumbing.jpg' => 'demo/categories/plumbing.jpg',
                'assets/demo/directory/category-electrical.jpg' => 'demo/categories/electrical.jpg',
                'assets/demo/directory/category-carpentry.jpg' => 'demo/categories/carpentry.jpg',
                'assets/demo/directory/category-maintenance.jpg' => 'demo/categories/cooling.jpg',
                default => $path,
            };
        }
        if (preg_match('~\Ademo/categories/[a-z-]+\.jpg\z~', $path)) {
            $path = 'assets/fixmate/categories/'.basename($path);
        } elseif ($table === 'portfolio_images' && preg_match('~\Ademo/portfolio/[a-z-]+\.jpg\z~', $path)) {
            $path = 'assets/'.$path;
        }
        if (preg_match('~\Aassets/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|gif|avif)\z~i', $path) && is_file(public_path($path))) {
            return [public_path($path), $target, false];
        }

        return null;
    }

    private function profileSource(User $user, SiteImages $images): ?array
    {
        if (! in_array($user->role, ['customer', 'vendor'], true)) {
            return null;
        }
        $directory = UpdateProfile::photoDirectory($user);
        if ($path = UpdateProfile::photoReference($user)) {
            return [Storage::disk('local')->path($path), $directory, true];
        }
        if (preg_match('~\Ademo/technicians/[a-z-]+\.webp\z~', $user->profile_image)
            && is_file(public_path('assets/'.$user->profile_image))) {
            return [public_path('assets/'.$user->profile_image), 'demo-technicians', false];
        }
        if ($user->role === 'vendor' && ($path = $images->technicianPhotoPath($user)) && Storage::disk('public')->fileExists($path)) {
            return [Storage::disk('public')->path($path), $directory, true];
        }

        return null;
    }

    private function upload(SiteImages $images, string $path, string $directory, bool $authenticated, int $id): string
    {
        $mime = mime_content_type($path);
        if (! in_array($mime, self::IMAGE_TYPES, true)) {
            throw new RuntimeException('Unsupported image type.');
        }
        $digest = hash_file('sha256', $path);
        if ($authenticated) {
            $digest = hash_hmac('sha256', $id.':'.$digest, (string) config('app.key'));
        }
        $assetKey = substr($digest, 0, 32);
        $cacheKey = $directory.'/'.$assetKey;
        if (isset($this->uploaded[$cacheKey])) {
            return $this->uploaded[$cacheKey];
        }

        $file = new UploadedFile($path, basename($path), $mime, null, true);
        $ref = $images->store($file, $directory, $authenticated, $assetKey);
        $url = $authenticated ? $images->authenticatedPhoto($ref, $directory)->getTargetUrl() : SiteImages::cloudinaryImageUrl($ref);
        if (! $url) {
            throw new RuntimeException('A delivery URL was not returned.');
        }
        $response = Http::timeout(20)->get($url);
        if (! $response->ok() || ! in_array(explode(';', (string) $response->header('Content-Type'))[0], self::IMAGE_TYPES, true)) {
            throw new RuntimeException('The uploaded asset could not be read.');
        }

        return $this->uploaded[$cacheKey] = $ref;
    }
}

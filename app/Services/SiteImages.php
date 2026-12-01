<?php

namespace App\Services;

use App\Models\Category;
use Cloudinary\Cloudinary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use League\Flysystem\CorruptedPathDetected;
use League\Flysystem\PathTraversalDetected;
use League\Flysystem\WhitespacePathNormalizer;
use Throwable;

class SiteImages
{
    public function store(UploadedFile $file, string $directory): string
    {
        try {
            if (config('cloudinary.image_driver') === 'cloudinary') {
                $result = $this->cloud()->uploadApi()->upload($file->getRealPath(), [
                    'public_id' => 'fixmate/'.$directory.'/'.Str::random(32),
                    'resource_type' => 'image',
                ]);
                $path = $result['secure_url'] ?? null;
            } else {
                $path = $file->store($directory, 'public');
            }

            if ($path) {
                return $path;
            }
        } catch (Throwable $exception) {
            report($exception);
        }

        throw ValidationException::withMessages(['image' => __('تعذر حفظ الصورة. حاول مرة أخرى.')]);
    }

    public function delete(string $image, string $directory): void
    {
        try {
            $cloudName = (string) parse_url((string) config('cloudinary.cloud_url'), PHP_URL_HOST);
            $remote = preg_quote($cloudName.'/image/upload/', '~');
            $folder = preg_quote('fixmate/'.$directory.'/', '~');
            if ($cloudName !== '' && preg_match('~\Ahttps://res\.cloudinary\.com/'.$remote.'v\d+/('.$folder.'[a-zA-Z0-9]{32})\.[a-z0-9]+\z~', $image, $parts)) {
                $this->cloud()->uploadApi()->destroy($parts[1], ['invalidate' => true]);
            } elseif ($path = $this->localPath($image, $directory)) {
                Storage::disk('public')->delete($path);
            }
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    public function localPath(string $image, string $directory): ?string
    {
        $path = ltrim($image, '/');
        if (str_starts_with($path, 'storage/')) {
            $path = substr($path, strlen('storage/'));
        }
        if (! str_starts_with($path, $directory.'/')) {
            return null;
        }

        try {
            return (new WhitespacePathNormalizer)->normalizePath($path) === $path ? $path : null;
        } catch (CorruptedPathDetected|PathTraversalDetected) {
            return null;
        }
    }

    public function categoryUrl(Category $category): string
    {
        if (filter_var($category->image, FILTER_VALIDATE_URL) && str_starts_with($category->image, 'https://')) {
            return $category->image;
        }

        if (($path = $this->localPath($category->image, 'categories')) && Storage::disk('public')->fileExists($path)) {
            return route('category.image.show', $category).'?v='.substr(hash('sha256', $category->image), 0, 12);
        }

        if (preg_match('~\Ademo/categories/[a-z-]+\.jpg\z~', $category->image)) {
            $legacy = 'assets/fixmate/categories/'.basename($category->image);
            if (is_file(public_path($legacy))) {
                return asset($legacy);
            }
        }

        $topic = match (true) {
            preg_match('/سباك|تسريب|مياه|ريّ|plumb/iu', $category->name) === 1 => 'plumbing',
            preg_match('/كهرب|إنار|شمس|شبك|electr/iu', $category->name) === 1 => 'electrical',
            preg_match('/نجار|خشب|أقفال|carpent/iu', $category->name) === 1 => 'carpentry',
            preg_match('/حدائق|زراع|garden/iu', $category->name) === 1 => 'garden',
            preg_match('/تنظيف|clean/iu', $category->name) === 1 => 'cleaning',
            preg_match('/مكيف|تدفئ|تبريد|hvac/iu', $category->name) === 1 => 'maintenance',
            default => 'tools',
        };

        return asset('assets/demo/directory/category-'.$topic.'.jpg');
    }

    private function cloud(): Cloudinary
    {
        return new Cloudinary(config('cloudinary.cloud_url'));
    }
}

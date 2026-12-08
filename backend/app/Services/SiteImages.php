<?php

namespace App\Services;

use App\Models\Category;
use App\Models\PortfolioImage;
use App\Models\User;
use App\Models\VendorService;
use Cloudinary\Cloudinary;
use GuzzleHttp\Exception\ConnectException;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use League\Flysystem\CorruptedPathDetected;
use League\Flysystem\PathTraversalDetected;
use League\Flysystem\WhitespacePathNormalizer;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class SiteImages
{
    private const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    public const LEGACY_IMAGE_TYPES = [...self::IMAGE_TYPES, 'image/gif', 'image/avif'];

    public function store(UploadedFile $file, string $directory, bool $authenticated = false, ?string $assetKey = null): string
    {
        $publicId = 'fixmate/'.$directory.'/'.($assetKey ?? Str::random(32));
        try {
            if (config('cloudinary.image_driver') === 'cloudinary') {
                $result = $this->cloud()->uploadApi()->upload($file->getRealPath(), [
                    'public_id' => $publicId,
                    'resource_type' => 'image',
                    'type' => $authenticated ? 'authenticated' : 'upload',
                    'overwrite' => false,
                ]);
                $format = $result['format'] ?? null;
                $path = $authenticated
                    ? (is_string($format) && in_array($format, ['jpg', 'jpeg', 'png', 'webp'], true)
                        ? 'cloudinary:'.$publicId.'.'.$format : null)
                    : ($result['secure_url'] ?? null);
            } else {
                $path = $file->store($directory, $authenticated ? 'local' : 'public');
            }

            if ($path) {
                return $path;
            }
        } catch (ConnectException $exception) {
            report($exception);
            throw ValidationException::withMessages([
                ($authenticated ? 'photo' : 'image') => __('Image storage could not be reached. Try uploading again.'),
            ]);
        } catch (Throwable $exception) {
            report($exception);
        }

        throw ValidationException::withMessages($authenticated
            ? ['photo' => __('We could not save the profile photo.')]
            : ['image' => __('تعذر حفظ الصورة. حاول مرة أخرى.')]);
    }

    public function delete(string $image, string $directory, bool $authenticated = false): void
    {
        try {
            if ($authenticated) {
                $private = self::authenticatedReference($image, $directory);
                if ($private) {
                    $this->cloud()->uploadApi()->destroy($private[0], ['type' => 'authenticated', 'invalidate' => true]);
                } elseif ($path = $this->localPath($image, $directory)) {
                    Storage::disk('local')->delete($path);
                }

                return;
            }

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

    public static function authenticatedReference(string $image, string $directory): ?array
    {
        $folder = preg_quote('fixmate/'.$directory.'/', '~');

        return preg_match('~\Acloudinary:('.$folder.'[a-zA-Z0-9]{32})\.(jpg|jpeg|png|webp)\z~', $image, $parts)
            ? [$parts[1], $parts[2]] : null;
    }

    public function authenticatedPhoto(string $image, string $directory): RedirectResponse
    {
        $reference = self::authenticatedReference($image, $directory);
        abort_unless($reference, 404);
        $url = $this->cloud()->uploadApi()->privateDownloadUrl($reference[0], $reference[1], [
            'type' => 'authenticated',
            'attachment' => false,
            'expires_at' => now()->addMinute()->timestamp,
        ]);

        return redirect()->away($url, 302, ['Cache-Control' => 'no-store, private', 'Referrer-Policy' => 'no-referrer']);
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

    public function categoryUrl(Category $category, bool $thumbnail = false): string
    {
        if (filter_var($category->image, FILTER_VALIDATE_URL) && str_starts_with($category->image, 'https://')) {
            if ($thumbnail && self::cloudinaryImageUrl($category->image)) {
                return str_replace('/image/upload/', '/image/upload/c_limit,w_640,q_auto/', $category->image);
            }

            return $category->image;
        }

        if (($path = $this->localPath($category->image, 'categories')) && Storage::disk('public')->fileExists($path)) {
            return route('category.image.show', $category).'?v='.substr(hash('sha256', $category->image), 0, 12);
        }

        $categoryImage = match ($category->image) {
            'assets/demo/directory/category-plumbing.jpg' => 'demo/categories/plumbing.jpg',
            'assets/demo/directory/category-electrical.jpg' => 'demo/categories/electrical.jpg',
            'assets/demo/directory/category-carpentry.jpg' => 'demo/categories/carpentry.jpg',
            'assets/demo/directory/category-maintenance.jpg' => 'demo/categories/cooling.jpg',
            default => $category->image,
        };
        if ($demo = self::demoCategoryUrl($categoryImage, $thumbnail)) {
            return $demo;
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

        return self::categoryAsset('assets/demo/directory/category-'.$topic.'.jpg', $thumbnail);
    }

    public static function demoCategoryUrl(?string $image, bool $thumbnail = false): ?string
    {
        if (! is_string($image) || ! preg_match('~\Ademo/categories/[a-z-]+\.jpg\z~', $image)) {
            return null;
        }

        $path = 'assets/fixmate/categories/'.basename($image);

        return is_file(public_path($path)) ? self::categoryAsset($path, $thumbnail) : null;
    }

    public static function cloudinaryImageUrl(?string $image): ?string
    {
        return $image && preg_match('~\Ahttps://res\.cloudinary\.com/[a-zA-Z0-9_-]+/image/upload/[a-zA-Z0-9_./,-]+\.(?:jpe?g|png|webp|gif|avif)\z~i', $image)
            ? $image : null;
    }

    public function portfolioImageUrl(PortfolioImage $photo, string $localRoute = 'api.site.portfolio.image'): ?string
    {
        if ($path = $this->localPath($photo->image, 'portfolio')) {
            return Storage::disk('public')->fileExists($path) ? route($localRoute, $photo) : null;
        }
        if ($url = self::cloudinaryImageUrl($photo->image)) {
            return $url;
        }
        if (preg_match('~\Ademo/portfolio/[a-z-]+\.jpg\z~', $photo->image) && is_file(public_path('assets/'.$photo->image))) {
            return self::staticAsset('assets/'.$photo->image);
        }

        return null;
    }

    public function offerImageUrl(VendorService $offer, string $localRoute = 'api.site.offers.image'): ?string
    {
        $offerUrl = self::cloudinaryImageUrl($offer->image);
        $serviceUrl = self::cloudinaryImageUrl($offer->service?->image);
        if ($offerUrl && str_contains($offerUrl, '/fixmate/vendor-offer-images/')) {
            return $offerUrl;
        }
        if ($offer->image && ($path = $this->localPath($offer->image, 'vendor-offer-images')) && Storage::disk('public')->fileExists($path)) {
            return route($localRoute, $offer);
        }
        if ($serviceUrl && str_contains($serviceUrl, '/fixmate/services/')) {
            return $serviceUrl;
        }

        return $offerUrl ?? $serviceUrl ?? self::demoCategoryUrl($offer->image) ?? self::demoCategoryUrl($offer->service?->image);
    }

    public function serveLocalOfferImage(VendorService $offer): Response
    {
        return $this->serveLocalImage($this->localPath((string) $offer->image, 'vendor-offer-images'));
    }

    public function serveLocalImage(?string $path, array $acceptedTypes = self::IMAGE_TYPES, ?string $cacheControl = null): Response
    {
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        abort_unless($path && $disk->fileExists($path), 404);
        $type = $disk->mimeType($path);
        abort_unless(in_array($type, $acceptedTypes, true), 404);

        $headers = ['Content-Type' => $type, 'X-Content-Type-Options' => 'nosniff'];
        if ($cacheControl !== null) {
            $headers['Cache-Control'] = $cacheControl;
        }

        return $disk->response($path, headers: $headers);
    }

    private static function categoryAsset(string $path, bool $thumbnail): string
    {
        if ($thumbnail) {
            $preview = dirname($path).'/thumbs/'.pathinfo($path, PATHINFO_FILENAME).'.webp';
            if (is_file(public_path($preview))) {
                return self::staticAsset($preview);
            }
        }

        return self::staticAsset($path);
    }

    public static function staticAsset(string $path): string
    {
        return config('site-images', [])[$path] ?? asset($path);
    }

    public function technicianPhotoUrl(User $technician): ?string
    {
        $image = $technician->profile_image;
        if ($technician->role === 'vendor' && ($uploaded = UpdateProfile::photoReference($technician))) {
            return route('api.site.technicians.photo', ['technician' => $technician, 'v' => hash('sha256', $uploaded)]);
        }

        if ($url = self::cloudinaryImageUrl($image)) {
            return $url;
        }

        if (is_string($image) && preg_match('~\Ademo/technicians/[a-z-]+\.webp\z~', $image)
            && is_file(public_path('assets/'.$image))) {
            return self::staticAsset('assets/'.$image);
        }

        $path = $this->technicianPhotoPath($technician);

        return $path !== null && Storage::disk('public')->fileExists($path)
            ? route('api.site.technicians.photo', $technician)
            : null;
    }

    public function technicianPhotoPath(User $technician): ?string
    {
        $image = $technician->profile_image;
        if (! is_string($image)) {
            return null;
        }

        foreach (['demo/vendors', 'profile-photos/'.$technician->id] as $directory) {
            $path = $this->localPath($image, $directory);
            if ($path && dirname($path) === $directory && preg_match('~\A[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)\z~i', basename($path))) {
                return $path;
            }
        }

        return null;
    }

    private function cloud(): Cloudinary
    {
        return new Cloudinary(config('cloudinary.cloud_url'));
    }
}

<?php

namespace App\Services\Admin;

use App\Models\Category;
use App\Models\Service;
use App\Models\VendorService;
use App\Services\SiteImages;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ServiceCatalog
{
    public function __construct(private SiteImages $images) {}

    public function pageData(array $filters): array
    {
        $search = trim($filters['search'] ?? '');
        $labels = new LocalizedSearch($search);
        $services = Service::with('category:id,name')->where('is_deleted', false)
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $service) => $labels->where($service, 'name')
                ->orWhere(fn (Builder $descriptions) => $labels->where($descriptions, 'description'))
                ->orWhereHas('category', fn (Builder $category) => $labels->where($category, 'name'))))
            ->when(isset($filters['category_id']), fn (Builder $query) => $query->where('category_id', $filters['category_id']))
            ->when(isset($filters['status']), fn (Builder $query) => $query->where('is_active', $filters['status'] === 'active'))
            ->latest()->latest('id')->paginate(6)->appends($filters)->through(function (Service $service) {
                $service->display_image_url = $this->imageUrl($service);

                return $service;
            });

        return ['services' => $services, 'categories' => Category::active()->orderBy('name')->get(['id', 'name']), 'filters' => $filters];
    }

    public function save(array $attributes, ?Service $service = null): Service
    {
        $file = $attributes['image'] ?? null;
        unset($attributes['image']);
        $image = $file ? $this->images->store($file, 'services') : null;

        try {
            return DB::transaction(function () use ($attributes, $service, $image) {
                if (! Category::active()->whereKey($attributes['category_id'])->lockForUpdate()->first()) {
                    throw ValidationException::withMessages(['category_id' => __('القسم المحدد غير متاح.')]);
                }
                $record = $service ? $this->lockedService($service) : new Service;
                $previous = $record->image;
                $record->fill($attributes);
                if ($image !== null) {
                    $record->image = $image;
                }
                if (! $record->exists) {
                    $record->approval_status = 'approved';
                    $record->is_active = true;
                    $record->is_deleted = false;
                }
                $record->save();

                if ($image && $previous) {
                    DB::afterCommit(fn () => $this->removeReplacedImage($previous));
                }

                return $record;
            }, 3);
        } catch (Throwable $exception) {
            if ($image !== null) {
                $this->images->delete($image, 'services');
            }

            throw $exception;
        }
    }

    public function updateStatus(Service $service, ?bool $active = null): Service
    {
        return DB::transaction(function () use ($service, $active) {
            $record = $this->lockedService($service);
            $record->is_active = $active ?? ! $record->is_active;
            $record->save();

            return $record;
        });
    }

    public function archive(Service $service): void
    {
        abort_unless(Service::whereKey($service->id)->where('is_deleted', false)->update(['is_deleted' => true]), 404);
    }

    public function image(Service $service): StreamedResponse
    {
        abort_if($service->is_deleted, 404);
        $path = $this->storedPath($service->image);
        abort_unless($path, 404);
        $disk = Storage::disk('public');
        $type = $disk->mimeType($path);
        abort_unless(in_array($type, ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'], true), 404);

        return $disk->response($path, headers: ['Content-Type' => $type, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-cache']);
    }

    private function lockedService(Service $service): Service
    {
        return Service::where('is_deleted', false)->lockForUpdate()->findOrFail($service->id);
    }

    private function imageUrl(Service $service): ?string
    {
        $image = $service->image;
        $path = ltrim($image, '/');

        return match (true) {
            filter_var($image, FILTER_VALIDATE_URL) !== false && in_array(parse_url($image, PHP_URL_SCHEME), ['http', 'https'], true) => $image,
            str_starts_with($path, 'assets/') && ! str_contains($path, '..') && is_file(public_path($path)) => asset($path),
            $this->storedPath($image) !== null => route('admin.services.image', $service).'?v='.substr(hash('sha256', $image), 0, 12),
            default => null,
        };
    }

    private function storedPath(string $image): ?string
    {
        $path = $this->images->localPath($image, 'services') ?? $this->images->localPath($image, 'demo/services');

        return $path && Storage::disk('public')->fileExists($path) ? $path : null;
    }

    private function removeReplacedImage(string $image): void
    {
        try {
            $local = $this->images->localPath($image, 'services');
            $references = $local ? [$local, 'storage/'.$local, '/'.$local, '/storage/'.$local] : [$image];
            if (! Service::whereIn('image', $references)->exists() && ! VendorService::whereIn('image', $references)->exists()) {
                $this->images->delete($image, 'services');
            }
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}

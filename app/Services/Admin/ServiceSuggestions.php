<?php

namespace App\Services\Admin;

use App\Models\Category;
use App\Models\Notification;
use App\Models\User;
use App\Models\VendorService;
use App\Services\SiteImages;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ServiceSuggestions
{
    public function __construct(private SiteImages $images) {}

    public function pageData(array $filters): array
    {
        $search = trim($filters['search'] ?? '');
        $term = '%'.$search.'%';
        $labels = new LocalizedSearch($search);
        $requests = $this->suggestedOffers()->with(['vendor:id,first_name,last_name', 'service.category'])
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $offer) => $offer
                ->whereHas('service', fn (Builder $service) => $labels->where($service, 'name'))
                ->orWhereHas('vendor', fn (Builder $vendor) => $vendor->where('first_name', 'like', $term)->orWhere('last_name', 'like', $term))))
            ->when(isset($filters['status']), fn (Builder $query) => $query->whereHas('service', fn (Builder $service) => $service->where('approval_status', $filters['status'])))
            ->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")->latest('updated_at')->latest('id')->paginate(6)->appends($filters);

        return ['requests' => $requests, 'filters' => $filters, 'imageUrls' => $requests->getCollection()->mapWithKeys(fn (VendorService $offer) => [$offer->id => $this->imageUrl($offer)])];
    }

    public function pendingCount(): int
    {
        return $this->suggestedOffers()
            ->whereHas('service', fn (Builder $service) => $service->where('approval_status', 'pending'))
            ->count();
    }

    private function suggestedOffers(): Builder
    {
        return VendorService::query()->whereHas('service', fn (Builder $service) => $service
            ->whereColumn('services.suggested_by', 'vendor_services.vendor_id'));
    }

    public function decide(VendorService $offer, array $data): string
    {
        $approved = $data['decision'] === 'active';
        $reason = $approved ? null : $data['rejection_reason'];

        DB::transaction(function () use ($offer, $approved, $reason) {
            $vendor = User::query()->lockForUpdate()->findOrFail($offer->vendor_id);
            $current = VendorService::query()->lockForUpdate()->findOrFail($offer->id);
            abort_unless($current->status === 'pending', 409);
            $service = $current->service()->lockForUpdate()->firstOrFail();
            abort_unless((int) $service->suggested_by === (int) $current->vendor_id && $service->approval_status === 'pending', 409);
            if ($approved) {
                abort_unless(! $service->is_deleted && Category::active()->whereKey($service->category_id)->lockForUpdate()->first(), 409);
            }
            $service->approval_status = $approved ? 'approved' : 'rejected';
            $service->rejection_reason = $reason;
            $service->save();
            $current->status = $approved ? 'active' : 'rejected';
            $current->rejection_reason = $reason;
            $current->save();
            Notification::create([
                'user_id' => $vendor->id,
                'title' => $approved ? 'تمت الموافقة على الخدمة' : 'لم تتم الموافقة على الخدمة',
                'message' => $service->name.($reason ? ' · '.$reason : ''),
                'type' => 'service',
            ]);
        }, 3);

        return __($approved ? 'تمت الموافقة على الخدمة بنجاح.' : 'تم رفض الخدمة بنجاح.');
    }

    public function image(VendorService $offer): StreamedResponse
    {
        $path = $this->storedImage($offer->image);
        abort_unless($path, 404);
        $disk = Storage::disk('public');
        $type = $disk->mimeType($path);
        abort_unless(in_array($type, ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'], true), 404);

        return $disk->response($path, headers: ['Content-Type' => $type, 'Cache-Control' => 'no-store', 'X-Content-Type-Options' => 'nosniff']);
    }

    private function imageUrl(VendorService $offer): ?string
    {
        $image = $offer->image;
        if (filter_var($image, FILTER_VALIDATE_URL) && in_array(parse_url($image, PHP_URL_SCHEME), ['http', 'https'], true)) {
            return $image;
        }
        $path = ltrim((string) $image, '/');
        if (str_starts_with($path, 'assets/') && ! str_contains($path, '..') && is_file(public_path($path))) {
            return asset($path);
        }

        return $this->storedImage($image) ? route('admin.service-requests.image', $offer) : null;
    }

    private function storedImage(?string $image): ?string
    {
        foreach (['vendor-offer-images', 'services', 'demo/services'] as $directory) {
            if (($path = $this->images->localPath((string) $image, $directory)) && Storage::disk('public')->fileExists($path)) {
                return $path;
            }
        }

        return null;
    }
}

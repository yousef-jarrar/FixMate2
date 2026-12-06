<?php

namespace App\Services\Vendor;

use App\Models\Category;
use App\Models\Service;
use App\Models\User;
use App\Models\VendorService;
use App\Services\SiteImages;
use Closure;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class VendorServices
{
    public function __construct(private SiteImages $images) {}

    public function forVendor(User $vendor): LengthAwarePaginator
    {
        return VendorService::query()
            ->with('service:id,name,image,category_id,suggested_by,approval_status,is_deleted')
            ->where('vendor_id', $vendor->id)
            ->latest('id')
            ->paginate(8);
    }

    public function store(User $vendor, array $data): VendorService
    {
        return $this->withImage($data, function (?string $image) use ($vendor, $data) {
            $owner = $this->lockActiveVendor($vendor);

            $service = Service::publishable()->sharedLock()->find($data['service_id']);

            if (! $service || ! $service->category()->active()->sharedLock()->first()) {
                throw ValidationException::withMessages(['service_id' => 'Select an available catalog service.']);
            }

            abort_if($service->vendorOffers()->blockingPublication($owner)->exists(), 409, 'You already have an offer for this service.');

            $offer = $service->vendorOffers()->where('vendor_id', $owner->id)->where('status', 'inactive')->latest('id')->first()
                ?? new VendorService;
            $previous = $offer->image;
            $offer->forceFill([
                'vendor_id' => $owner->id,
                'service_id' => $service->id,
                'price' => $data['price'],
                'description' => $data['description'],
                'duration_minutes' => $data['duration_minutes'] ?? null,
                'image' => $image ?? ($previous ?: $service->image),
                'status' => 'active',
                'rejection_reason' => null,
            ])->save();
            $this->removeReplacedImage($image, $previous);

            return $offer->refresh()->setRelation('service', $service);
        });
    }

    public function suggest(User $vendor, array $data): VendorService
    {
        return $this->withImage($data, function (string $image) use ($vendor, $data) {
            $this->lockActiveVendor($vendor);
            $category = $this->suggestionCategory($vendor, $data);

            $service = Service::forceCreate([
                'category_id' => $category->id,
                'suggested_by' => $vendor->id,
                'name' => $data['name'],
                'description' => $data['description'],
                'image' => $image,
                'approval_status' => 'pending',
            ]);

            return VendorService::forceCreate([
                'vendor_id' => $vendor->id,
                'service_id' => $service->id,
                'description' => $data['description'],
                'price' => $data['price'],
                'duration_minutes' => $data['duration_minutes'],
                'image' => $image,
                'status' => 'pending',
            ])->refresh()->setRelation('service', $service);
        });
    }

    public function resubmitSuggestion(User $vendor, string $id, array $data): VendorService
    {
        abort_unless(VendorService::where('vendor_id', $vendor->id)->whereKey($id)->exists(), 404);

        return $this->withImage($data, function (?string $image) use ($vendor, $id, $data) {
            $offer = $this->lockOwnedOffer($vendor, $id);
            $service = $offer->service()->lockForUpdate()->firstOrFail();
            $offer->setRelation('service', $service);
            abort_unless($offer->canResubmitSuggestion(), 409, __('Only rejected suggestions can be sent for review again.'));
            $category = $this->suggestionCategory($vendor, $data, $service);
            $previousImages = array_unique([$offer->image, $service->image]);

            $service->forceFill([
                'category_id' => $category->id,
                'name' => $data['name'],
                'description' => $data['description'],
                'image' => $image ?? $service->image,
                'approval_status' => 'pending',
                'rejection_reason' => null,
            ])->save();
            $offer->forceFill(Arr::only($data, ['price', 'description', 'duration_minutes']) + [
                'image' => $image ?? $offer->image,
                'status' => 'pending',
                'rejection_reason' => null,
            ])->save();

            foreach ($previousImages as $previous) {
                $this->removeReplacedImage($image, $previous);
            }

            return $offer->refresh()->setRelation('service', $service);
        });
    }

    private function suggestionCategory(User $vendor, array $data, ?Service $except = null): Category
    {
        $category = Category::active()->lockForUpdate()->find($data['category_id']);
        if (! $category) {
            throw ValidationException::withMessages(['category_id' => __('القسم المحدد غير متاح.')]);
        }

        $sameName = $category->services()->where('name', $data['name'])->where('is_deleted', false);
        if ($except) {
            $sameName->whereKeyNot($except->id);
        }
        abort_if((clone $sameName)->publishable()->exists(), 409,
            __('This service is already in the catalog. Add an offer for it from My services.'));
        abort_if($sameName->where('suggested_by', $vendor->id)->where('approval_status', 'pending')->exists(), 409,
            __('You already have a suggestion for this service awaiting review.'));

        return $category;
    }

    public function update(User $vendor, string $id, array $data): VendorService
    {
        abort_unless(VendorService::where('vendor_id', $vendor->id)->whereKey($id)->exists(), 404);

        return $this->withImage($data, function (?string $image) use ($vendor, $id, $data) {
            $offer = $this->lockOwnedOffer($vendor, $id);
            abort_unless($offer->status === 'active', 409, 'Only active offers can be updated.');

            $previous = $offer->image;
            $offer->forceFill(Arr::only($data, ['price', 'description', 'duration_minutes']));
            if ($image !== null) {
                $offer->image = $image;
            }
            $offer->save();
            $this->removeReplacedImage($image, $previous);

            return $offer->refresh()->load('service:id,name,image');
        });
    }

    private function withImage(array $data, Closure $save): VendorService
    {
        $image = isset($data['image']) ? $this->images->store($data['image'], 'vendor-offer-images') : null;
        try {
            return DB::transaction(fn () => $save($image), 3);
        } catch (Throwable $failure) {
            if ($image) {
                $this->images->delete($image, 'vendor-offer-images');
            }
            throw $failure;
        }
    }

    private function removeReplacedImage(?string $image, ?string $previous): void
    {
        if ($image && $previous) {
            DB::afterCommit(function () use ($previous) {
                if (! VendorService::where('image', $previous)->exists() && ! Service::where('image', $previous)->exists()) {
                    $this->images->delete($previous, 'vendor-offer-images');
                }
            });
        }
    }

    public function archive(User $vendor, string $id): void
    {
        DB::transaction(function () use ($vendor, $id) {
            $offer = $this->lockOwnedOffer($vendor, $id);
            abort_unless(in_array($offer->status, ['active', 'inactive'], true), 409, 'Only published offers can be archived.');

            $offer->status = 'inactive';
            $offer->save();
        }, 3);
    }

    private function lockOwnedOffer(User $vendor, string $id): VendorService
    {
        $owner = $this->lockActiveVendor($vendor);

        return VendorService::where('vendor_id', $owner->id)->lockForUpdate()->findOrFail($id);
    }

    private function lockActiveVendor(User $vendor): User
    {
        $owner = User::lockForUpdate()->findOrFail($vendor->id);
        abort_unless($owner->role === 'vendor' && $owner->status === 'active', 403);

        return $owner;
    }
}

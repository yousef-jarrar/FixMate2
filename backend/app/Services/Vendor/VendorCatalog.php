<?php

namespace App\Services\Vendor;

use App\Models\Service;
use App\Models\User;
use App\Support\LocalizedSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class VendorCatalog
{
    public function availableServices(User $vendor, string $search, bool $includeUnavailable = false): LengthAwarePaginator
    {
        $labels = new LocalizedSearch($search);

        $blockingOffer = fn (Builder $offers) => $offers->blockingPublication($vendor);

        return Service::publishable()->select(['id', 'name', 'category_id'])
            ->with('category:id,name')
            ->whereHas('category', fn (Builder $category) => $category->active())
            ->when($includeUnavailable,
                fn (Builder $services) => $services->withExists(['vendorOffers as has_existing_offer' => $blockingOffer]),
                fn (Builder $services) => $services->whereDoesntHave('vendorOffers', $blockingOffer))
            ->when($search !== '', fn (Builder $services) => $labels->where($services, 'name'))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(20)
            ->appends(['search' => $search] + ($includeUnavailable ? ['include_unavailable' => 1] : []));
    }
}

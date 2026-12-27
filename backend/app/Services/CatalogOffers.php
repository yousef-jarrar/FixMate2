<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Review;
use App\Models\Service;
use App\Models\VendorService;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;

class CatalogOffers
{
    public function matching(array $filters): Builder
    {
        $term = trim($filters['search'] ?? '');
        $search = new LocalizedSearch($term);
        $offers = VendorService::bookable()->select('vendor_services.*')
            ->addSelect(['rating' => $this->rating()])
            ->when($term !== '', fn (Builder $query) => $query->where(fn (Builder $matches) => $matches
                ->whereHas('service', fn (Builder $service) => $search->where($service, 'name'))
                ->orWhereHas('service.category', fn (Builder $category) => $search->where($category, 'name'))
                ->orWhereHas('vendor', fn (Builder $vendor) => $vendor
                    ->whereRaw("CONCAT_WS(' ', first_name, last_name) LIKE ?", ['%'.$term.'%']))))
            ->when($filters['category'] ?? null, fn (Builder $query, int $category) => $query
                ->whereHas('service', fn (Builder $service) => $service->where('category_id', $category)))
            ->when(isset($filters['min_price']), fn (Builder $query) => $query->where('price', '>=', $filters['min_price']))
            ->when(isset($filters['max_price']), fn (Builder $query) => $query->where('price', '<=', $filters['max_price']))
            ->when(isset($filters['min_rating']), fn (Builder $query) => $query->where($this->rating(), '>=', $filters['min_rating']));

        if ($city = $filters['location'] ?? null) {
            [$english, $districts] = config('jordan_areas')[$city];
            $names = [$city, $english, ...array_keys($districts), ...array_values($districts)];
            $offers->whereHas('vendor', fn (Builder $vendor) => $vendor
                ->where(fn (Builder $matches) => $matches->whereIn('location', $names)
                    ->orWhereHas('vendorProfile', fn (Builder $profile) => $profile->where(function (Builder $areas) use ($names) {
                        foreach ($names as $name) {
                            $areas->orWhereJsonContains('service_areas', $name);
                        }
                    }))));
        }

        return $offers;
    }

    public function orderOffers(Builder $offers, ?string $sort): Builder
    {
        match ($sort) {
            'price_asc' => $offers->orderBy('price'),
            'price_desc' => $offers->orderByDesc('price'),
            'rating' => $offers->orderByDesc('rating'),
            default => null,
        };

        return $offers->latest('id');
    }

    public function categories(array $filters): Builder
    {
        $matches = $this->matching($filters)->addSelect([
            'category_key' => Service::query()->select('category_id')->whereColumn('services.id', 'vendor_services.service_id'),
        ]);
        $summary = VendorService::query()->fromSub($matches, 'matches')
            ->selectRaw('category_key, COUNT(*) AS offer_count, COUNT(DISTINCT service_id) AS service_count, MIN(price) AS min_price, MAX(price) AS max_price, MAX(rating) AS rating, MAX(id) AS latest_offer')
            ->groupBy('category_key');
        $categories = Category::active()->select('categories.*', 'summary.offer_count', 'summary.service_count');
        $join = array_filter(array_diff_key($filters, ['sort' => true]), fn ($value) => $value !== null && $value !== '')
            ? 'joinSub' : 'leftJoinSub';
        $categories->$join($summary, 'summary', 'summary.category_key', '=', 'categories.id');

        match ($filters['sort'] ?? null) {
            'price_asc' => $categories->orderByRaw('summary.min_price IS NULL')->orderBy('summary.min_price'),
            'price_desc' => $categories->orderByDesc('summary.max_price'),
            'rating' => $categories->orderByDesc('summary.rating'),
            'latest' => $categories->orderByDesc('summary.latest_offer'),
            default => null,
        };

        return $categories->orderBy('categories.name')->orderBy('categories.id');
    }

    private function rating(): Builder
    {
        return Review::publishedTechnicianReviews()->selectRaw('AVG(rating)')
            ->whereColumn('reviews.reviewed_user_id', 'vendor_services.vendor_id');
    }
}

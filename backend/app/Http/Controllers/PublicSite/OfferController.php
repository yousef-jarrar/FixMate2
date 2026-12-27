<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\CatalogFilterRequest;
use App\Http\Resources\Customer\OfferResource;
use App\Models\BookingSetting;
use App\Models\Category;
use App\Models\Favorite;
use App\Models\VendorService;
use App\Services\CatalogOffers;
use App\Services\Customer\CustomerSchedule;
use App\Services\SiteImages;
use App\Support\JordanAreas;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class OfferController extends Controller
{
    public function index(CatalogFilterRequest $request, CatalogOffers $catalog): JsonResponse
    {
        $filters = $request->validated();
        $offers = $catalog->orderOffers($catalog->matching($filters), $filters['sort'] ?? null)
            ->with('service.category:id,name', 'vendor:id,first_name,last_name', 'vendor.vendorProfile:id,user_id,service_areas')
            ->paginate(9);

        $customer = $request->user('web');
        app(CustomerSchedule::class)->markToday($offers->getCollection(), $customer);
        $savedIds = $customer?->role === 'customer' ? Favorite::where('customer_id', $customer->id)
            ->whereIn('vendor_service_id', $offers->getCollection()->pluck('id'))
            ->pluck('vendor_service_id') : collect();

        return OfferResource::collection($offers)
            ->additional([
                'saved_ids' => $savedIds,
            ] + $this->filterOptions())
            ->response()->header('Cache-Control', 'no-store');
    }

    public function categories(CatalogFilterRequest $request, CatalogOffers $catalog, SiteImages $images): JsonResponse
    {
        $categories = $catalog->categories($request->validated())->paginate(9)
            ->through(fn (Category $category) => [
                'id' => $category->id,
                'name' => __($category->name),
                'description' => __($category->description ?? ''),
                'image_url' => $images->categoryUrl($category),
                'offer_count' => (int) $category->offer_count,
                'service_count' => (int) $category->service_count,
            ]);

        return response()->json($categories->toArray() + $this->filterOptions());
    }

    private function filterOptions(): array
    {
        return [
            'categories' => Category::active()->orderBy('name')->get(['id', 'name', 'description'])
                ->map(fn (Category $category) => [
                    'id' => $category->id, 'name' => __($category->name), 'description' => __($category->description ?? ''),
                ]),
            'locations' => $this->cityOptions(),
        ];
    }

    public function locations(): JsonResponse
    {
        return response()->json($this->cityOptions());
    }

    private function cityOptions(): array
    {
        $cities = JordanAreas::cities();

        return app()->isLocale('en') ? $cities : array_combine(array_keys($cities), array_keys($cities));
    }

    public function show(Request $request, string $offer, CustomerSchedule $schedule): JsonResponse
    {
        $listing = $this->offers()->findOrFail($offer);
        $customer = $request->user('web');
        $slot = $schedule->nextSlot($customer?->role === 'customer' ? $customer : null, $listing);
        $next = $slot ? ['date' => $slot['date'], 'time' => $slot['start_time']] : null;

        return (new OfferResource($listing))->additional([
            'saved' => $customer?->role === 'customer' && Favorite::where('customer_id', $customer->id)
                ->where('vendor_service_id', $listing->id)->exists(),
            'deposit_percentage' => BookingSetting::depositPercentage(),
            'next_appointment' => $next,
        ])
            ->response()->header('Cache-Control', 'no-store');
    }

    private function offers(): Builder
    {
        return VendorService::bookable()->with('service.category:id,name', 'vendor:id,first_name,last_name', 'vendor.vendorProfile:id,user_id,service_areas');
    }

    public function image(string $offer, SiteImages $images): Response
    {
        $listing = VendorService::bookable()->findOrFail($offer);
        if ($url = SiteImages::cloudinaryImageUrl($listing->image)) {
            return redirect()->away($url);
        }

        return $images->serveLocalOfferImage($listing);
    }
}

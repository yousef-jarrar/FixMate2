<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Review;
use App\Models\VendorProfile;
use App\Models\VendorService;
use App\Services\CatalogOffers;
use App\Services\SiteImages;
use App\Support\JordanAreas;
use App\Support\TechnicianTrades;
use Illuminate\Http\JsonResponse;

class HomeController extends Controller
{
    public function __invoke(SiteImages $images, CatalogOffers $catalog): JsonResponse
    {
        $categories = $catalog->categories([])->reorder('categories.id')->limit(6)->get()
            ->map(fn (Category $category) => [
                'id' => $category->id,
                'name' => __($category->name),
                'description' => __($category->description ?? ''),
                'image_url' => $images->categoryUrl($category, thumbnail: true),
                'service_count' => (int) $category->service_count,
            ]);

        $areas = JordanAreas::names();
        $locations = app()->isLocale('en')
            ? $areas + array_combine($areas, $areas)
            : array_combine(array_keys($areas), array_keys($areas)) + array_flip($areas);
        $rating = Review::publishedTechnicianReviews()
            ->whereColumn('reviews.reviewed_user_id', 'vendor_profiles.user_id')
            ->selectRaw('avg(rating)');
        $technicians = VendorProfile::select(['id', 'user_id', 'work_type'])
            ->addSelect(['rating' => $rating])
            ->where('application_status', 'approved')
            ->whereIn('user_id', VendorService::bookable()->select('vendor_id'))
            ->with('user:id,first_name,last_name,location,profile_image')
            ->latest('id')->limit(9)->get();
        $highlights = app(\App\Services\TechnicianHighlights::class)->forVendors($technicians->pluck('user_id'));
        $technicians = $technicians->map(fn (VendorProfile $profile) => $highlights[$profile->user_id] + [
                'approved' => true,
                'id' => $profile->user_id,
                'name' => trim($profile->user->first_name.' '.$profile->user->last_name),
                'trade' => TechnicianTrades::label($profile->work_type),
                'location' => $locations[$profile->user->location] ?? '',
                'photo_url' => $images->technicianPhotoUrl($profile->user),
                'rating' => $profile->rating === null ? null : round((float) $profile->rating, 1),
            ]);

        $counts = VendorService::bookable()
            ->selectRaw('COUNT(DISTINCT vendor_id) AS technicians, COUNT(DISTINCT service_id) AS services')
            ->first();
        $statistics = [
            'technicians' => (int) $counts->technicians,
            'services' => (int) $counts->services,
            'visits' => Booking::where('status', 'completed')->count(),
        ];

        return response()->json(compact('categories', 'technicians', 'statistics'));
    }
}

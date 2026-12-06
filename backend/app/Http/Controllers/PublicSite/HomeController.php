<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Review;
use App\Models\VendorProfile;
use App\Models\VendorService;
use App\Services\SiteImages;
use App\Support\JordanAreas;
use App\Support\TechnicianTrades;
use Illuminate\Http\JsonResponse;

class HomeController extends Controller
{
    public function __invoke(SiteImages $images): JsonResponse
    {
        $categories = Category::active()->orderBy('id')->limit(6)
            ->get(['id', 'name', 'description', 'image'])
            ->map(fn (Category $category) => [
                'id' => $category->id,
                'name' => __($category->name),
                'description' => __($category->description ?? ''),
                'image_url' => $images->categoryUrl($category, thumbnail: true),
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
            ->latest('id')->limit(9)->get()
            ->map(fn (VendorProfile $profile) => [
                'id' => $profile->user_id,
                'name' => trim($profile->user->first_name.' '.$profile->user->last_name),
                'trade' => TechnicianTrades::label($profile->work_type),
                'location' => $locations[$profile->user->location] ?? '',
                'photo_url' => $images->technicianPhotoUrl($profile->user),
                'rating' => $profile->rating === null ? null : round((float) $profile->rating, 1),
            ]);

        return response()->json(compact('categories', 'technicians'));
    }
}

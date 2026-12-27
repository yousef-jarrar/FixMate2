<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Http\Resources\Customer\OfferResource;
use App\Models\PortfolioImage;
use App\Models\PortfolioProject;
use App\Models\Review;
use App\Models\User;
use App\Models\VendorService;
use App\Services\SiteImages;
use App\Services\UpdateProfile;
use App\Support\JordanAreas;
use App\Support\TechnicianTrades;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class TechnicianController extends Controller
{
    public function photo(User $technician, SiteImages $images, UpdateProfile $profiles): Response
    {
        abort_unless($technician->role === 'vendor' && $technician->vendorProfile()->where('application_status', 'approved')->exists()
            && VendorService::bookable()->where('vendor_id', $technician->id)->exists(), 404);
        if ($photo = $profiles->photoResponse($technician)) {
            return $photo;
        }

        return $images->serveLocalImage($images->technicianPhotoPath($technician));
    }

    public function index(Request $request, SiteImages $images): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'trade' => ['nullable', 'string', Rule::in(array_keys(config('technician_trades', [])))],
        ]);
        $name = trim($filters['search'] ?? '');
        /** @var LengthAwarePaginator<int, User> $technicians */
        $technicians = User::whereIn('id', VendorService::bookable()->select('vendor_id'))
            ->with('vendorProfile:id,user_id,bio,work_type,experience_years,application_status')
            ->when($filters['trade'] ?? null, fn (Builder $query, string $trade) => $query->whereHas('vendorProfile',
                fn (Builder $profile) => $profile->whereIn('work_type', TechnicianTrades::values($trade))))
            ->when($name !== '', function (Builder $query) use ($name) {
                foreach (preg_split('/\s+/', $name) ?: [] as $word) {
                    $query->where(fn (Builder $match) => $match
                        ->where('first_name', 'like', '%'.$word.'%')
                        ->orWhere('last_name', 'like', '%'.$word.'%'));
                }
            })
            ->orderBy('first_name')->orderBy('last_name')->orderBy('id')
            ->select(['id', 'first_name', 'last_name', 'location', 'profile_image'])
            ->addSelect(['rating' => Review::publishedTechnicianReviews()
                ->whereColumn('reviews.reviewed_user_id', 'users.id')->selectRaw('AVG(rating)')])
            ->paginate(9);
        $highlights = app(\App\Services\TechnicianHighlights::class)->forVendors($technicians->getCollection()->pluck('id'));
        $technicians->through(fn (User $vendor) => $this->summary($vendor, $images) + $highlights[$vendor->id] + [
            'approved' => $vendor->vendorProfile?->application_status === 'approved',
            'rating' => $vendor->rating === null ? null : round((float) $vendor->rating, 1),
        ]);

        return response()->json($technicians->toArray() + ['trades' => TechnicianTrades::options()]);
    }

    public function trades(): JsonResponse
    {
        return response()->json(['data' => TechnicianTrades::options()]);
    }

    public function show(string $technician, SiteImages $images): JsonResponse
    {
        $offers = VendorService::bookable()->where('vendor_id', $technician);
        abort_unless((clone $offers)->exists(), 404);
        $vendor = User::with('vendorProfile')->findOrFail($technician);
        $reviews = Review::publishedTechnicianReviews()->where('reviewed_user_id', $vendor->id);
        $projects = PortfolioProject::where('vendor_id', $vendor->id)->where('is_active', true)
            ->with(['images' => fn ($query) => $query->where('is_active', true)->orderBy('id')])->latest('id')->limit(8)->get();

        $listings = $offers->with('service.category:id,name', 'vendor:id,first_name,last_name')->limit(9)->get();
        app(\App\Services\Customer\CustomerSchedule::class)->markToday($listings, request()->user('web'));

        return response()->json($this->summary($vendor, $images) + [
            'areas' => JordanAreas::labels($vendor->vendorProfile?->service_areas ?? []),
            'offers' => OfferResource::collection($listings),
            'rating' => $reviews->avg('rating'),
            'reviews' => $reviews->latest('id')->paginate(8, ['id', 'rating', 'comment', 'created_at']),
            'projects' => $projects->map(fn (PortfolioProject $project) => $project->only(['id', 'name', 'description']) + [
                'images' => $project->images->map(fn (PortfolioImage $image) => $images->portfolioImageUrl($image))->filter()->values(),
            ]),
        ]);
    }

    private function summary(User $vendor, SiteImages $images): array
    {
        $profile = $vendor->vendorProfile;
        $cities = JordanAreas::names();
        $city = array_key_exists($vendor->location ?? '', $cities)
            ? $vendor->location
            : array_search($vendor->location, $cities, true);

        return [
            'id' => $vendor->id,
            'name' => trim($vendor->first_name.' '.$vendor->last_name),
            'bio' => $profile?->bio ? __($profile->bio) : null,
            'trade' => TechnicianTrades::label($profile?->work_type),
            'location' => $city ? (app()->isLocale('en') ? $cities[$city] : $city) : null,
            'experience_years' => $profile?->experience_years === null ? null : (int) $profile->experience_years,
            'photo_url' => $profile?->application_status === 'approved' ? $images->technicianPhotoUrl($vendor) : null,
        ];
    }

    public function image(string $image, SiteImages $images): Response
    {
        $photo = PortfolioImage::where('is_active', true)->whereHas('project', fn ($query) => $query->where('is_active', true))
            ->with('project')->findOrFail($image);
        abort_unless(VendorService::bookable()->where('vendor_id', $photo->project->vendor_id)->exists(), 404);
        if ($url = SiteImages::cloudinaryImageUrl($photo->image)) {
            return redirect()->away($url);
        }
        $path = $images->localPath($photo->image, 'portfolio');
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        abort_unless($path && $disk->exists($path), 404);

        return $disk->response($path, null, ['X-Content-Type-Options' => 'nosniff']);
    }
}

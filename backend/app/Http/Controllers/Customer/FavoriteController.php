<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Customer\OfferResource;
use App\Models\Favorite;
use App\Models\VendorService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FavoriteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $favorites = Favorite::where('customer_id', $request->user()->id)
            ->whereHas('offer', fn (Builder $offers) => $offers->bookable())
            ->with('offer.service.category:id,name', 'offer.vendor:id,first_name,last_name')
            ->latest('id')->paginate(9)->through(fn (Favorite $favorite) => $favorite->offer);

        app(\App\Services\Customer\CustomerSchedule::class)->markToday($favorites->getCollection(), $request->user());

        return OfferResource::collection($favorites)->response()->header('Cache-Control', 'no-store, private');
    }

    public function update(Request $request, string $offer): Response
    {
        $data = $request->validate(['saved' => ['required', 'boolean']]);
        $attributes = ['customer_id' => $request->user()->id, 'vendor_service_id' => $offer];

        if ($data['saved']) {
            VendorService::bookable()->findOrFail($offer);
            Favorite::firstOrCreate($attributes);
        } else {
            Favorite::where($attributes)->delete();
        }

        return response()->noContent();
    }
}

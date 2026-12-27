<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\BookingDateRequest;
use App\Http\Resources\Customer\OfferResource;
use App\Models\Booking;
use App\Models\Favorite;
use App\Models\VendorService;
use App\Services\Customer\CustomerSchedule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OfferController extends Controller
{
    public function show(Request $request, string $offer, CustomerSchedule $schedule): JsonResponse
    {
        $today = now(Booking::SCHEDULE_TIMEZONE);

        $listing = $this->offers()->findOrFail($offer);
        $dates = $schedule->availableDates($request->user(), $listing);

        return (new OfferResource($listing))->additional([
            'available_dates' => $dates,
            'next_available_date' => $dates[0] ?? null,
            'first_date' => $today->toDateString(),
            'last_date' => $today->copy()->addDays(CustomerSchedule::DAYS_AHEAD)->toDateString(),
            'saved' => Favorite::where('customer_id', $request->user()->id)->where('vendor_service_id', $offer)->exists(),
        ])->response()->header('Cache-Control', 'no-store, private');
    }

    public function availability(BookingDateRequest $request, string $offer, CustomerSchedule $schedule): JsonResponse
    {
        $service = VendorService::bookable()->findOrFail($offer);
        $slots = $schedule->slots($request->user(), $service, $request->validated('date'));

        return response()->json(['data' => $slots])->header('Cache-Control', 'no-store, private');
    }

    private function offers(): Builder
    {
        return VendorService::bookable()->with('service.category:id,name', 'vendor:id,first_name,last_name', 'vendor.vendorProfile:id,user_id,service_areas');
    }
}

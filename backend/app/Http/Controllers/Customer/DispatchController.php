<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\Customer\BookingResource;
use App\Http\Resources\Customer\OfferResource;
use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\RapidRequest;
use App\Models\Service;
use App\Models\VendorService;
use App\Services\Customer\NearbyTechnicians;
use App\Services\Customer\RapidDispatch;
use App\Support\JordanAreas;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DispatchController extends Controller
{
    public function options(): JsonResponse
    {
        return response()->json([
            'areas' => JordanAreas::names(),
            'services' => Service::whereIn('id', VendorService::bookable()->whereHas('vendor.vendorProfile',
                fn ($profile) => $profile->where('application_status', 'approved'))->select('service_id'))
                ->orderBy('name')->get(['id', 'name'])->map(fn (Service $service) => ['id' => $service->id, 'name' => __($service->name)]),
            'window_hours' => RapidDispatch::WINDOW_HOURS,
            'response_minutes' => Booking::RESPONSE_MINUTES,
            'rapid_fee' => BookingSetting::rapidFee(),
        ]);
    }

    public function nearby(Request $request, NearbyTechnicians $technicians, RapidDispatch $dispatch): JsonResponse
    {
        $data = $request->validate($this->rules() + ['max_price' => ['nullable', ...$this->budgetRules()]]);
        $fee = BookingSetting::rapidFee();
        $offers = $dispatch->matches($request->user(), $data, $fee)
            ->map(function (array $match) use ($technicians, $data, $fee) {
                $offer = $match['offer'];
                $profile = $offer->vendor->vendorProfile;
                $located = $profile->base_latitude !== null && $profile->base_longitude !== null;

                return (new OfferResource($offer))->resolve() + [
                    'total_price' => number_format((float) $offer->price + (float) $fee, 2, '.', ''),
                    'latitude' => $located ? round((float) $profile->base_latitude, 2) : null,
                    'longitude' => $located ? round((float) $profile->base_longitude, 2) : null,
                    'distance_km' => $located ? $technicians->distance($data['latitude'], $data['longitude'], $profile->base_latitude, $profile->base_longitude) : null,
                    'next_visit' => CarbonImmutable::parse($match['slot']['date'].' '.$match['slot']['start_time'], Booking::SCHEDULE_TIMEZONE)->toIso8601String(),
                ];
            })->sortBy(fn (array $offer) => $offer['distance_km'] ?? INF)->take(30)->values();

        return response()->json(['data' => $offers, 'rapid_fee' => $fee])->header('Cache-Control', 'no-store, private');
    }

    public function index(Request $request): JsonResponse
    {
        $requests = RapidRequest::where('customer_id', $request->user()->id);
        $active = (clone $requests)->whereNull('booking_id')->where('expires_at', '>', now())
            ->latest('id')->first(['id', 'expires_at']);
        $records = $requests->with(['service:id,name',
            'booking' => fn ($query) => $query->where('customer_id', $request->user()->id)->with('payment'),
        ])
            ->latest('id')->paginate(10, ['id', 'service_id', 'booking_id', 'expires_at', 'area', 'rapid_fee'])
            ->through(fn (RapidRequest $rapid) => $rapid->only(['id', 'service_id', 'booking_id', 'expires_at', 'area', 'rapid_fee']) + [
                'service' => $rapid->service ? ['id' => $rapid->service->id, 'name' => __($rapid->service->name)] : null,
                'expired' => $rapid->expires_at->isPast(),
                'booking' => $rapid->booking ? ['id' => $rapid->booking->id] + BookingResource::actions($rapid->booking) : null,
            ]);

        return response()->json($records->toArray() + ['active_request' => $active])
            ->header('Cache-Control', 'no-store, private');
    }

    public function store(Request $request, RapidDispatch $dispatch): JsonResponse
    {
        $data = $request->validate($this->rules() + [
            'max_price' => ['required', ...$this->budgetRules()],
            'quoted_rapid_fee' => ['sometimes', 'numeric', 'decimal:0,2', 'between:0,99999'],
        ]);
        $rapid = $dispatch->send($request->user(), $data);

        return response()->json(['id' => $rapid->id, 'expires_at' => $rapid->expires_at], 201);
    }

    private function budgetRules(): array
    {
        return ['numeric', 'min:0.01', 'max:99999', 'decimal:0,2'];
    }

    private function rules(): array
    {
        return [
            'service_id' => ['required', 'integer', 'min:1'],
            'area' => ['required', 'string', Rule::in(array_keys(JordanAreas::names()))],
            'latitude' => ['required', 'numeric', 'between:29,34'],
            'longitude' => ['required', 'numeric', 'between:34,40'],
        ];
    }
}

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
use App\Services\Customer\CustomerSchedule;
use App\Services\Customer\RapidDispatch;
use App\Support\JordanAreas;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;

class DispatchController extends Controller
{
    public function options(): JsonResponse
    {
        return response()->json([
            'areas' => JordanAreas::names(),
            'services' => Service::whereIn('id', VendorService::bookable()->whereHas('vendor.vendorProfile',
                fn ($profile) => $profile->where('application_status', 'approved'))->select('service_id'))
                ->with('category:id,name')->orderBy('name')->get(['id', 'name', 'category_id'])
                ->map(fn (Service $service) => [
                    'id' => $service->id,
                    'name' => __($service->name),
                    'category' => $service->category?->name,
                    'category_label' => $service->category ? __($service->category->name) : null,
                ]),
            'window_hours' => CustomerSchedule::RAPID_WINDOW_HOURS,
            'response_minutes' => Booking::RESPONSE_MINUTES,
            'rapid_fee' => BookingSetting::rapidFee(),
        ]);
    }

    public function nearby(Request $request, RapidDispatch $dispatch): JsonResponse
    {
        $data = $request->validate($this->rules() + ['max_price' => ['nullable', ...$this->budgetRules()]]);
        $fee = BookingSetting::rapidFee();
        $offers = $this->offerPreviews($dispatch->matches($request->user(), $data, $fee), $fee);

        return response()->json(['data' => $offers, 'rapid_fee' => $fee])->header('Cache-Control', 'no-store, private');
    }

    private function offerPreviews(Collection $matches, string $fee): Collection
    {
        return $matches->take(30)->map(function (array $match) use ($fee) {
            $offer = $match['offer'];
            $profile = $offer->vendor->vendorProfile;
            $located = $profile->base_latitude !== null && $profile->base_longitude !== null;

            return (new OfferResource($offer))->resolve() + [
                'total_price' => number_format((float) $offer->price + (float) $fee, 2, '.', ''),
                'latitude' => $located ? round((float) $profile->base_latitude, 2) : null,
                'longitude' => $located ? round((float) $profile->base_longitude, 2) : null,
                'distance_km' => $match['distance_km'],
                'next_visit' => $match['slot'] === null ? null
                    : CarbonImmutable::parse($match['slot']['date'].' '.$match['slot']['start_time'], Booking::SCHEDULE_TIMEZONE)->toIso8601String(),
            ];
        });
    }

    public function index(Request $request): JsonResponse
    {
        $requests = RapidRequest::where('customer_id', $request->user()->id)->whereNull('customer_deleted_at');
        $active = (clone $requests)->whereNull('booking_id')->where('expires_at', '>', now())
            ->latest('id')->first(['id', 'expires_at']);
        if ($active) {
            $active->technician_count = $active->offers()->distinct()->count('vendor_id');
        }
        $records = $requests->with(['service:id,name',
            'booking' => fn ($query) => $query->where('customer_id', $request->user()->id)->with('payment'),
        ])
            ->latest('id')->paginate(10, ['id', 'service_id', 'booking_id', 'expires_at', 'area', 'rapid_fee', 'target_offer_id', 'declined_at', 'cancelled_at'])
            ->through(fn (RapidRequest $rapid) => $rapid->only(['id', 'service_id', 'booking_id', 'expires_at', 'area', 'rapid_fee', 'target_offer_id', 'declined_at', 'cancelled_at']) + [
                'service' => $rapid->service ? ['id' => $rapid->service->id, 'name' => __($rapid->service->name)] : null,
                'expired' => ! $rapid->expires_at->isFuture(),
                'booking' => $rapid->booking ? ['id' => $rapid->booking->id] + BookingResource::actions($rapid->booking) : null,
            ]);

        return response()->json($records->toArray() + ['active_request' => $active])
            ->header('Cache-Control', 'no-store, private');
    }

    public function store(Request $request, RapidDispatch $dispatch): JsonResponse
    {
        $data = $request->validate($this->rules() + [
            'max_price' => ['required', ...$this->budgetRules()],
            'target_offer_id' => ['sometimes', 'integer', 'min:1', 'prohibits:excluded_offer_id'],
            'excluded_offer_id' => ['sometimes', 'integer', 'min:1'],
            'quoted_rapid_fee' => ['sometimes', 'numeric', 'decimal:0,2', 'between:0,99999'],
        ]);
        ['request' => $rapid, 'matches' => $matches] = $dispatch->send($request->user(), $data);

        return response()->json([
            'id' => $rapid->id,
            'technician_count' => $matches->pluck('offer.vendor_id')->unique()->count(),
            'expires_at' => $rapid->expires_at,
            'rapid_fee' => $rapid->rapid_fee,
            'data' => $this->offerPreviews($matches, $rapid->rapid_fee),
        ], 201);
    }

    public function cancel(Request $request, string $rapid, RapidDispatch $dispatch): Response
    {
        $dispatch->cancel($request->user(), $rapid);

        return response()->noContent();
    }

    public function destroy(Request $request, string $rapid, RapidDispatch $dispatch): JsonResponse|Response
    {
        $data = $request->validate(['expected' => ['sometimes', 'in:pending,booked,closed']]);
        if (! $dispatch->removeFromHistory($request->user(), $rapid, $data['expected'] ?? 'closed')) {
            return response()->json(['message' => __('The request status changed. Review it before deleting.')], 409);
        }

        return response()->noContent();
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

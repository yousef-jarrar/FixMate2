<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\RapidRequest;
use App\Models\User;
use App\Models\VendorService;
use App\Services\Vendor\VendorBookings;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class RapidDispatch
{
    public function __construct(
        private NearbyTechnicians $technicians,
        private CustomerSchedule $schedule,
        private CustomerBookings $bookings,
        private VendorBookings $decisions,
    ) {}

    /** @return array{request: RapidRequest, matches: Collection} */
    public function send(User $customer, array $data): array
    {
        $vendorId = isset($data['target_offer_id'])
            ? VendorService::whereKey($data['target_offer_id'])->value('vendor_id')
            : null;

        return DB::transaction(function () use ($customer, $data, $vendorId) {
            User::whereKey(array_filter([$customer->id, $vendorId]))->orderBy('id')->lockForUpdate()->get();
            abort_if(RapidRequest::where('customer_id', $customer->id)->whereNull('booking_id')->where('expires_at', '>', now())->exists(),
                409, 'You already have an active quick repair request.');

            $rates = BookingSetting::rates(lock: true);
            $fee = BookingSetting::rapidFee(lock: true);
            abort_if((int) round((float) ($data['quoted_rapid_fee'] ?? 0) * 100) !== (int) round((float) $fee * 100),
                409, 'The quick repair fee changed. Search again to see the new total.');
            unset($data['quoted_rapid_fee']);
            if ($vendorId !== null && $this->busyNow($vendorId, lock: true)) {
                abort(response()->json(['code' => 'target_unavailable'], 409));
            }
            $matches = $this->matches($customer, $data, $fee);
            $offers = $matches->pluck('offer');
            if ($offers->isEmpty() && isset($data['target_offer_id'])) {
                abort(409, 'The selected offer does not match the visit area or budget, or is no longer active.');
            }
            abort_if($offers->isEmpty(), 409, __('No matching technician is available in this area for the selected budget.'));

            unset($data['excluded_offer_id']);
            $request = RapidRequest::forceCreate($rates + $data + [
                'customer_id' => $customer->id, 'expires_at' => now()->addMinutes(Booking::RESPONSE_MINUTES), 'rapid_fee' => $fee,
            ]);
            $request->offers()->attach($offers->pluck('id')->all());
            foreach ($offers->unique('vendor_id') as $offer) {
                Notification::create([
                    'user_id' => $offer->vendor_id,
                    'type' => 'booking',
                    'title' => 'Quick repair request #'.$request->id,
                    'message' => 'A matching request is available under Quick repairs for '.$data['area'].'.',
                ]);
            }

            return ['request' => $request, 'matches' => $matches];
        }, 3);
    }

    public function cancel(User $customer, string $id): void
    {
        DB::transaction(function () use ($customer, $id) {
            $request = RapidRequest::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            if ($request->cancelled_at) {
                return;
            }

            abort_if($request->booking_id || $request->declined_at || ! $request->expires_at->isFuture(),
                409, 'This request is no longer available.');

            $now = now();
            $request->forceFill(['cancelled_at' => $now, 'expires_at' => $now])->save();
        });
    }

    public function removeFromHistory(User $customer, string $id, string $expected): bool
    {
        return DB::transaction(function () use ($customer, $id, $expected) {
            $request = RapidRequest::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            if ($request->customer_deleted_at !== null) {
                return true;
            }

            $now = now();
            $state = $request->booking_id ? 'booked' : ($request->expires_at->gt($now) ? 'pending' : 'closed');
            if ($state !== $expected) {
                return false;
            }

            $changes = ['customer_deleted_at' => $now];
            if ($state === 'pending') {
                $changes += ['cancelled_at' => $now, 'expires_at' => $now];
            }
            $request->forceFill($changes)->save();

            return true;
        }, 3);
    }

    public function matches(User $customer, array $data, string $fee): Collection
    {
        $position = [$data['latitude'], $data['longitude']];

        return $this->technicians->offers($data['service_id'])
            ->when(isset($data['target_offer_id']), fn ($query) => $query->whereKey($data['target_offer_id']))
            ->when(isset($data['excluded_offer_id']), fn ($query) => $query->whereNotIn('vendor_id',
                VendorService::whereKey($data['excluded_offer_id'])->select('vendor_id')))
            ->when(isset($data['max_price']), fn ($query) => $query->whereRaw('price + ? <= ?', [$fee, $data['max_price']]))
            ->get()
            ->filter(fn (VendorService $offer) => $this->technicians->covers($offer, $data['area']))
            ->map(fn (VendorService $offer) => [
                'offer' => $offer,
                'slot' => isset($data['target_offer_id']) ? null : $this->nextSlot($customer, $offer),
                'distance_km' => $this->technicians->distanceToOffer($offer, $position),
            ])
            ->filter(fn (array $match) => isset($data['target_offer_id']) || $match['slot'] !== null)
            ->sortBy(fn (array $match) => $match['distance_km'] ?? INF)
            ->values();
    }

    public function accept(User $vendor, string $id): Booking
    {
        return DB::transaction(function () use ($vendor, $id) {
            $request = RapidRequest::lockForUpdate()->findOrFail($id);
            abort_unless($request->offers()->where('vendor_id', $vendor->id)->exists(), 404);
            abort_if($request->booking_id || $request->declined_at || ! $request->expires_at->isFuture(), 409, 'This request is no longer available.');
            $offer = $this->technicians->offers($request->service_id)->where('vendor_id', $vendor->id)
                ->when($request->target_offer_id, fn ($query) => $query->whereKey($request->target_offer_id))
                ->whereRaw('price + ? <= ?', [$request->rapid_fee, $request->max_price])->get()
                ->first(fn (VendorService $candidate) => $this->technicians->covers($candidate, $request->area));
            abort_if(! $offer, 409, 'The service or coverage has changed.');
            if ($request->target_offer_id) {
                User::whereKey([$request->customer_id, $vendor->id])->orderBy('id')->lockForUpdate()->get();
                abort_if($this->busyNow($vendor->id, lock: true), 409, 'You have no matching time available.');
            }

            $onDemandDeadline = $request->target_offer_id
                ? CarbonImmutable::instance($request->created_at)->addHours(CustomerSchedule::RAPID_WINDOW_HOURS)
                : null;
            $slot = $onDemandDeadline === null ? $this->nextSlot($request->customer, $offer) : [];
            abort_if($slot === null, 409, 'You have no matching time available.');

            $booking = $this->bookings->store($request->customer, (string) $offer->id, $slot + [
                'quoted_price' => $offer->price,
                'quoted_duration' => $offer->durationMinutes(),
                'rapid_fee' => $request->rapid_fee,
                'visit_area' => $request->area,
                'visit_latitude' => $request->latitude,
                'visit_longitude' => $request->longitude,
            ], rapid: true, onDemandDeadline: $onDemandDeadline, requestRates: $request->only([
                'service_commission', 'rapid_commission', 'deposit_percentage',
            ]));
            $this->decisions->decide($vendor, (string) $booking->id, 'approved');
            $request->forceFill(['booking_id' => $booking->id])->save();

            return $booking;
        }, 3);
    }

    public function decline(User $vendor, string $id): void
    {
        DB::transaction(function () use ($vendor, $id) {
            $request = RapidRequest::lockForUpdate()->findOrFail($id);
            abort_unless($request->target_offer_id && $request->offers()->whereKey($request->target_offer_id)
                ->where('vendor_id', $vendor->id)->exists(), 404);
            abort_if($request->booking_id || $request->declined_at || ! $request->expires_at->isFuture(), 409, 'This request is no longer available.');

            $request->forceFill(['declined_at' => now(), 'expires_at' => now()])->save();
        }, 3);
    }

    private function busyNow(int $vendorId, bool $lock): bool
    {
        $now = now(Booking::SCHEDULE_TIMEZONE);
        $time = $now->toTimeString();

        return Booking::blockingSlot()
            ->whereHas('vendorService', fn ($offer) => $offer->where('vendor_id', $vendorId))
            ->where('booking_date', $now->toDateString())
            ->where('start_time', '<=', $time)
            ->where('end_time', '>', $time)
            ->when($lock, fn ($query) => $query->lockForUpdate())
            ->first(['id']) !== null;
    }

    private function nextSlot(User $customer, VendorService $offer): ?array
    {
        $now = now(Booking::SCHEDULE_TIMEZONE);
        $deadline = $now->copy()->addHours(CustomerSchedule::RAPID_WINDOW_HOURS);
        foreach (array_unique([$now->toDateString(), $deadline->toDateString()]) as $date) {
            $slots = $this->schedule->slots($customer, $offer, $date, rapid: true);
            if ($slots !== []) {
                return $slots[0] + ['date' => $date];
            }
        }

        return null;
    }
}

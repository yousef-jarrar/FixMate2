<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\User;
use App\Models\VendorService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class CustomerBookings
{
    public function __construct(private CustomerSchedule $schedule) {}

    public function store(User $customer, string $offerId, array $data, bool $rapid = false, ?CarbonImmutable $onDemandDeadline = null, ?array $requestRates = null): Booking
    {
        $vendorId = VendorService::bookable()->findOrFail($offerId)->vendor_id;

        return DB::transaction(function () use ($customer, $offerId, $vendorId, $data, $rapid, $onDemandDeadline, $requestRates) {
            $participants = User::whereKey([$customer->id, $vendorId])->orderBy('id')->lockForUpdate()->get();
            $owner = $participants->find($customer->id);
            abort_unless($owner?->role === 'customer' && $owner->status === 'active', 403);

            $offer = VendorService::bookable()->where('vendor_id', $vendorId)->lockForUpdate()->findOrFail($offerId);
            $service = $offer->service()->publishable()->sharedLock()->firstOrFail();
            $service->category()->active()->sharedLock()->firstOrFail();

            abort_unless((float) $offer->price === (float) $data['quoted_price']
                && $offer->durationMinutes() === (int) $data['quoted_duration'], 409, 'The offer changed. Review the current price and duration before booking.');

            if ($onDemandDeadline !== null) {
                $slot = $this->schedule->onDemandSlot($owner, $offer, $onDemandDeadline);
                abort_if($slot === null, 409, 'You have no matching time available.');
                $data['date'] = $slot['date'];
                unset($slot['date']);
            } else {
                $slot = $this->scheduledSlot($owner, $offer, $data, $rapid);
            }

            $rapidFee = $data['rapid_fee'] ?? '0.00';
            $total = number_format((float) $offer->price + (float) $rapidFee, 2, '.', '');
            $rates = $requestRates ?? BookingSetting::rates(lock: true);
            $depositRate = $rates['deposit_percentage'] ?? BookingSetting::depositPercentage(lock: true);
            $booking = Booking::forceCreate($slot + [
                'customer_id' => $owner->id,
                'vendor_service_id' => $offer->id,
                'booking_date' => $data['date'],
                'service_name' => $service->name,
                'service_description' => $offer->description ?: $service->description ?: '',
                'original_price' => $total,
                'rapid_fee' => $rapidFee,
                'service_commission' => $rates['service_commission'],
                'rapid_commission' => $rates['rapid_commission'],
                'deposit_amount' => $depositRate === null ? null : round((float) $total * $depositRate / 100, 2),
                'visit_area' => $data['visit_area'],
                'visit_notes' => $data['visit_notes'] ?? null,
                'visit_latitude' => $data['visit_latitude'] ?? null,
                'visit_longitude' => $data['visit_longitude'] ?? null,
                'replacement_for_id' => $data['replacement_for_id'] ?? null,
                'replacement_summary' => $data['replacement_summary'] ?? null,
                'status' => 'pending',
            ]);

            Notification::create([
                'user_id' => $vendorId,
                'booking_id' => $booking->id,
                'title' => $booking->replacement_for_id ? 'Replacement booking request' : 'New booking request',
                'message' => $booking->service_name,
                'type' => 'booking',
            ]);

            return $booking;
        }, 3);
    }

    private function scheduledSlot(User $owner, VendorService $offer, array $data, bool $rapid): array
    {
        $slots = collect($this->schedule->slots($owner, $offer, $data['date'], lock: true, rapid: $rapid));
        if (isset($data['availability_id'], $data['start_time'])) {
            $slot = $slots->first(fn (array $slot) => $slot['availability_id'] === (int) $data['availability_id']
                && $slot['start_time'] === $data['start_time']);
            abort_if($slot === null, 409, 'This time is no longer available. Choose another appointment.');
        } else {
            $slot = $slots->sortBy('start_time')->first();
            abort_if($slot === null, 409, 'No appointments on this date. Choose another day.');
        }

        return $slot;
    }
}

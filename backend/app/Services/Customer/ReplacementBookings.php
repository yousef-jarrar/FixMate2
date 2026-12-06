<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ReplacementBookings
{
    public function __construct(
        private NearbyTechnicians $nearby,
        private CustomerSchedule $schedule,
        private CustomerBookings $bookings,
    ) {}

    public function source(User $customer, string $id): Booking
    {
        $original = Booking::where('customer_id', $customer->id)->with('vendorService', 'payment')->findOrFail($id);
        abort_unless($original->wasCancelledByTechnician(), 409, __('Only bookings cancelled by the technician can be continued.'));

        return $original;
    }

    public function preview(User $customer, Booking $original): array
    {
        $live = $this->activeReplacement($original);
        $percentage = BookingSetting::depositPercentage();
        $choices = $live ? [] : $this->nearby->offers($original->vendorService->service_id)
            ->where('vendor_id', '!=', $original->vendorService->vendor_id)
            ->get()
            ->filter(fn ($offer) => $this->nearby->covers($offer, (string) $original->visit_area))
            ->map(function ($offer) use ($customer, $percentage) {
                $slot = $this->schedule->nextSlot($customer, $offer);
                if ($slot === null) {
                    return null;
                }

                return [
                    'id' => $offer->id,
                    'technician' => trim($offer->vendor->first_name.' '.$offer->vendor->last_name),
                    'price' => $offer->price,
                    'duration_minutes' => $offer->durationMinutes(),
                    'deposit' => $percentage === null ? null : $this->money(round((float) $offer->price * $percentage / 100, 2)),
                    'appointment' => $slot,
                ];
            })
            ->filter()->sortBy(fn ($choice) => [$choice['appointment']['date'], $choice['appointment']['start_time'], (float) $choice['price']])
            ->take(8)->values()->all();

        return [
            'service' => __($original->service_name),
            'area' => $original->visit_area,
            'refund_amount' => $original->cancellation_refund_amount === null ? null : $this->money($original->cancellation_refund_amount),
            'payment_status' => $original->payment?->status,
            'replacement_id' => $live?->id,
            'options' => $choices,
        ];
    }

    public function send(User $customer, string $id, array $data): Booking
    {
        return DB::transaction(function () use ($customer, $id, $data) {
            $original = $this->source($customer, $id);
            $root = $original->replacement_for_id ?? $original->id;
            Booking::withTrashed()->where('customer_id', $customer->id)->lockForUpdate()->findOrFail($root);
            $original = $this->source($customer, $id);
            abort_if($this->activeReplacement($original), 409, __('You already have a replacement request for this booking.'));

            $offer = $this->nearby->offers($original->vendorService->service_id)
                ->where('vendor_id', '!=', $original->vendorService->vendor_id)
                ->find($data['offer_id']);
            abort_unless($offer && $this->nearby->covers($offer, (string) $original->visit_area), 409,
                __('This technician no longer covers the original request.'));

            return $this->bookings->store($customer, (string) $offer->id, $data + [
                'replacement_for_id' => $root,
                'visit_area' => $original->visit_area,
                'visit_notes' => $original->visit_notes,
                'visit_latitude' => $original->visit_latitude,
                'visit_longitude' => $original->visit_longitude,
            ]);
        }, 3);
    }

    private function activeReplacement(Booking $original): ?Booking
    {
        $latest = Booking::withTrashed()->where('customer_id', $original->customer_id)
            ->where('replacement_for_id', $original->replacement_for_id ?? $original->id)->latest('id')->first();

        return $latest && ! in_array($latest->currentStatus(), ['expired', 'rejected', 'cancelled'], true) ? $latest : null;
    }

    private function money(mixed $value): string
    {
        return number_format((float) $value, 2, '.', '');
    }
}

<?php

namespace App\Http\Resources\Admin;

use App\Models\Booking;
use Illuminate\Http\Request;

class BookingDetailResource extends BookingListResource
{
    public function toArray(Request $request): array
    {
        /** @var Booking $booking */
        $booking = $this->resource;
        $payment = $booking->payment;
        $refund = $booking->refundRequest;
        $cancelledBy = $booking->cancelledByUser;

        return parent::toArray($request) + [
            'service_description' => filled($booking->service_description) ? __($booking->service_description) : null,
            'customer_email' => $booking->customer?->email,
            'technician_email' => $booking->vendorService?->vendor?->email,
            'visit_area' => $booking->visit_area,
            'rapid_fee' => $booking->rapid_fee,
            'location' => $booking->visitLocation(),
            'earnings' => $booking->walletTransactions->first()?->serviceEarnings($booking),
            'archived_at' => $booking->deleted_at?->toIso8601String(),
            'payment' => $payment ? $payment->only(['id', 'status', 'amount']) + [
                'paid_at' => $payment->paid_at?->toIso8601String(),
                'balance_paid_amount' => $payment->balance_paid_amount,
                'balance_paid_at' => $payment->balance_paid_at?->toIso8601String(),
                'remaining_amount' => $booking->outstandingAmount(),
            ] : null,
            'refund' => $refund?->only(['status', 'reason', 'refund_amount']),
            'objection_deadline' => $booking->objection_deadline?->toIso8601String(),
            'cancellation' => $booking->cancellation_refund_amount === null ? null : [
                'refund_amount' => $booking->cancellation_refund_amount,
                'platform_share' => $booking->cancellation_platform_share ?? '0.00',
                'vendor_share' => $booking->cancellation_vendor_amount ?? '0.00',
            ],
            'cancelled_by' => $cancelledBy ? trim($cancelledBy->first_name.' '.$cancelledBy->last_name) : null,
            'cancellation_penalty' => $booking->cancelled_at ? $booking->cancellation_penalty : null,
            'timeline' => $this->timeline($booking),
        ];
    }

    private function timeline(Booking $booking): array
    {
        return collect([
            'created' => $booking->created_at,
            'approved' => $booking->approved_at,
            'customer_completed' => $booking->customer_completed_at,
            'technician_completed' => $booking->vendor_completed_at,
            'completed' => $booking->completed_at,
            'cancelled' => $booking->cancelled_at,
        ])->filter()->sortBy(fn ($date) => $date->timestamp)
            ->map(fn ($date, $event) => ['event' => $event, 'at' => $date->toIso8601String()])
            ->values()->all();
    }
}

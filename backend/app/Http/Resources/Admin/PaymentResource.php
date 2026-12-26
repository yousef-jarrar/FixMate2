<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class PaymentResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        $booking = $this->booking;

        return $this->resource->only(['id', 'booking_id', 'status', 'amount', 'payment_method']) + [
            'customer_name' => $this->name($booking?->customer),
            'service_name' => __($booking?->service_name ?? ''),
            'booking_archived' => $booking?->trashed() ?? false,
            'paid_at' => $this->paid_at?->format('Y-m-d H:i'),
            'refund_amount' => $this->status === 'refunded'
                ? ($booking?->refundRequest?->refund_amount ?? $booking?->cancellation_refund_amount ?? $this->amount)
                : null,
            'total_received' => $this->status === 'paid' ? round((float) $this->amount + (float) $this->balance_paid_amount, 2) : null,
        ];
    }
}

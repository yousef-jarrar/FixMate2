<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class RefundResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        $booking = $this->booking;

        return $this->resource->only(['id', 'booking_id', 'status', 'reason', 'refund_amount', 'is_no_show']) + [
            'customer_name' => $this->name($this->customer),
            'technician_name' => $this->name($booking?->vendorService?->vendor),
            'service_name' => __($booking?->service_name ?? $booking?->vendorService?->service?->name ?? '', [], 'en'),
            'original_price' => $booking?->original_price,
            'paid_amount' => $booking?->payment?->amount,
            'completed_at' => $booking?->completed_at?->format('Y-m-d H:i'),
            'created_at' => $this->created_at?->format('Y-m-d H:i'),
            'reviewed_at' => $this->reviewed_at?->format('Y-m-d H:i'),
        ];
    }
}

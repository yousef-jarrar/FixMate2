<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class CancellationResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'original_price', 'cancellation_penalty']) + [
            'service_name' => __($this->service_name ?? '', [], 'en'),
            'customer_name' => $this->name($this->customer),
            'booking_date' => $this->booking_date?->toDateString(),
            'cancelled_at' => $this->cancelled_at?->format('Y-m-d H:i'),
            'cancelled_by' => $this->cancelledByUser?->role,
        ];
    }
}

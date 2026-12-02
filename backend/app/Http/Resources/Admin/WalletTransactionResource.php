<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class WalletTransactionResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'booking_id', 'transaction_type', 'amount']) + [
            'technician_name' => $this->name($this->whenLoaded('vendor', fn () => $this->vendor, null)),
            'service_name' => __($this->whenLoaded('booking', fn () => $this->booking->service_name, '') ?? '', [], 'en'),
            'description' => __($this->description ?? '', [], 'en'),
            'created_at' => $this->created_at?->format('Y-m-d H:i'),
        ];
    }
}

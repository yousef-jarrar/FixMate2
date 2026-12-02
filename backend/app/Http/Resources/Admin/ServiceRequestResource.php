<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class ServiceRequestResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'price', 'duration_minutes', 'status', 'rejection_reason']) + [
            'name' => __($this->service?->name ?? '', [], 'en'),
            'category_name' => __($this->service?->category?->name ?? '', [], 'en'),
            'technician_name' => $this->name($this->vendor),
            'description' => __($this->description ?? '', [], 'en'),
        ];
    }
}

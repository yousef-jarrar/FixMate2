<?php

namespace App\Http\Resources\Customer;

use App\Services\SiteImages;
use App\Support\JordanAreas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OfferResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'service_id' => $this->service_id,
            'name' => __($this->service->name),
            'description' => __($this->description ?: $this->service->description ?: ''),
            'category' => __($this->service->category->name),
            'image_url' => app(SiteImages::class)->offerImageUrl($this->resource),
            'technician' => trim($this->vendor->first_name.' '.$this->vendor->last_name),
            'technician_url' => '/technicians/'.$this->vendor->id,
            'areas' => $this->vendor->relationLoaded('vendorProfile') ? JordanAreas::labels($this->vendor->vendorProfile?->service_areas ?? []) : [],
            'price' => $this->price,
            'rating' => $this->rating === null ? null : round((float) $this->rating, 1),
            'available_today' => $this->when(isset($this->available_today), (bool) $this->available_today),
            'duration_minutes' => $this->resource->durationMinutes(),
        ];
    }
}

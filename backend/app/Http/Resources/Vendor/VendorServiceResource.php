<?php

namespace App\Http\Resources\Vendor;

use App\Services\SiteImages;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only([
            'id', 'service_id', 'price', 'duration_minutes', 'description', 'status', 'rejection_reason',
        ]) + [
            'name' => $this->service ? __($this->service->name) : null,
            'suggestion_name' => $this->service?->name,
            'category_id' => $this->service?->category_id,
            'can_resubmit_suggestion' => $this->resource->canResubmitSuggestion(),
            'image_url' => app(SiteImages::class)->offerImageUrl($this->resource,
                $this->status === 'active' ? 'api.site.offers.image' : 'api.vendor.services.image'),
        ];
    }
}

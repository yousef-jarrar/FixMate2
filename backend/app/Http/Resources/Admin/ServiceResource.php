<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class ServiceResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'name', 'description', 'category_id', 'is_active']) + [
            'name_label' => __($this->name),
            'description_label' => __($this->description ?? ''),
            'category_name' => __($this->category?->name ?? ''),
            'image_url' => $this->display_image_url,
        ];
    }
}

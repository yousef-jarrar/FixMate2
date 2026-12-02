<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class CategoryResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'name', 'description', 'services_count']) + [
            'name_label' => __($this->name, [], 'en'),
            'description_label' => __($this->description ?? '', [], 'en'),
        ];
    }
}

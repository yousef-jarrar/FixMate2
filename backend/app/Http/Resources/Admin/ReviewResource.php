<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class ReviewResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'rating', 'comment']) + [
            'reviewer_name' => $this->name($this->reviewer),
            'reviewed_name' => $this->name($this->reviewedUser),
            'is_active' => (bool) $this->is_active,
        ];
    }
}

<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class UserResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'email', 'role', 'gender', 'status']) + [
            'name' => $this->name($this->resource),
            'created_at' => $this->created_at?->toDateString(),
        ];
    }
}

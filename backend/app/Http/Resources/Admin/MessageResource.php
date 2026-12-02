<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MessageResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->only(['id', 'subject', 'status']) + [
            'sender_name' => $this->name($this->sender),
            'sender_role' => $this->sender?->role,
            'preview' => Str::limit($this->message ?? '', 70),
            'created_at' => $this->created_at?->format('Y-m-d H:i'),
        ];
    }
}

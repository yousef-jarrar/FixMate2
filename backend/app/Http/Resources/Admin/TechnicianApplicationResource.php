<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class TechnicianApplicationResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name($this->user),
            'work_type' => __($this->work_type ?? '', [], 'en'),
            'status' => $this->application_status,
            'applied_at' => $this->applied_at?->toDateString(),
        ];
    }
}

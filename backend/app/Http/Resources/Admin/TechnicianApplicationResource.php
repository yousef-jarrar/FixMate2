<?php

namespace App\Http\Resources\Admin;

use App\Support\TechnicianTrades;
use Illuminate\Http\Request;

class TechnicianApplicationResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name($this->user),
            'work_type' => TechnicianTrades::label($this->work_type),
            'status' => $this->application_status,
            'applied_at' => $this->applied_at?->toDateString(),
        ];
    }
}

<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use Illuminate\Http\Resources\Json\JsonResource;

abstract class AdminResource extends JsonResource
{
    protected function name(?User $user): ?string
    {
        return $user ? trim($user->first_name.' '.$user->last_name) : null;
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorService extends Model
{
    public function scopeBookable(Builder $query): Builder
    {
        return $query->where('status', 'active')
            ->whereHas('vendor', fn (Builder $vendor) => $vendor->where('role', 'vendor')->where('status', 'active'))
            ->whereHas('service', fn (Builder $service) => $service->publishable()->whereHas('category', fn (Builder $category) => $category->active()));
    }

    public function durationMinutes(): int
    {
        return $this->duration_minutes > 0 ? $this->duration_minutes : 60;
    }

    public function scopeBlockingPublication(Builder $query, User $vendor): Builder
    {
        return $query->where('vendor_id', $vendor->id)->where('status', '!=', 'inactive');
    }

    public function canResubmitSuggestion(): bool
    {
        return $this->status === 'rejected'
            && $this->service?->approval_status === 'rejected'
            && ! $this->service->is_deleted
            && (int) $this->service->suggested_by === (int) $this->vendor_id;
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'vendor_id');
    }
}

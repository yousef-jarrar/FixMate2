<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class RapidRequest extends Model
{
    protected function casts(): array
    {
        return ['expires_at' => 'datetime', 'customer_deleted_at' => 'datetime', 'declined_at' => 'datetime', 'cancelled_at' => 'datetime'];
    }

    public function scopeOfferedTo(Builder $query, int $vendor): Builder
    {
        return $query->whereHas('offers', fn (Builder $offers) => $offers->where('vendor_id', $vendor));
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereNull('booking_id')->where('expires_at', '>', now());
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function offers(): BelongsToMany
    {
        return $this->belongsToMany(VendorService::class, 'rapid_candidates');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    public const UPDATED_AT = null;

    protected $casts = ['is_active' => 'boolean'];

    public function scopePublishedTechnicianReviews(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->whereHas('booking', fn (Builder $booking) => $booking
                ->where('status', 'completed')->whereNotNull('completed_at')
                ->whereColumn('bookings.customer_id', 'reviews.reviewer_id')
                ->whereHas('vendorService', fn (Builder $offer) => $offer
                    ->whereColumn('vendor_services.vendor_id', 'reviews.reviewed_user_id')));
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }

    public function reviewedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_user_id');
    }
}

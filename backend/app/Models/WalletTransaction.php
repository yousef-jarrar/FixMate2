<?php

namespace App\Models;

use App\Services\Customer\BookingLifecycle;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WalletTransaction extends Model
{
    use HasFactory;

    public const UPDATED_AT = null;

    protected $fillable = [
        'vendor_id',
        'booking_id',
        'transaction_type',
        'amount',
        'description',
    ];

    public function scopeServicePayouts(Builder $query): Builder
    {
        return $query->where('transaction_type', 'payout')->where('description', BookingLifecycle::COMPLETION_PAYOUT);
    }

    public function serviceEarnings(?Booking $booking): ?array
    {
        if (! $booking || $this->transaction_type !== 'payout' || $this->description !== BookingLifecycle::COMPLETION_PAYOUT) {
            return null;
        }

        return [
            'service_total' => $booking->original_price,
            'platform_commission' => round((float) $booking->original_price - (float) $this->amount, 2),
            'technician_net' => $this->amount,
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'vendor_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id')->withTrashed();
    }
}

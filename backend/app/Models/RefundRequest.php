<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RefundRequest extends Model
{
    use HasFactory;

    public const UPDATED_AT = null;

    protected $casts = ['reviewed_at' => 'datetime', 'is_no_show' => 'boolean'];

    protected $fillable = [
        'booking_id',
        'customer_id',
        'reason',
        'evidence_path',
        'is_no_show',
        'status',
        'admin_response',
        'refund_amount',
        'reviewed_at',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id')->withTrashed();
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }
}

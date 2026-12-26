<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notification extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['user_id', 'booking_id', 'action_record_id', 'title', 'message', 'type'];

    public function contactMessage(): BelongsTo
    {
        return $this->belongsTo(ContactMessage::class, 'action_record_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactMessage extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime'];
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function markReviewed(): bool
    {
        return (bool) static::whereKey($this->id)->where('status', 'pending')->update(['status' => 'reviewed', 'reviewed_at' => now()]);
    }
}

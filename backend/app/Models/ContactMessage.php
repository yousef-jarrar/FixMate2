<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactMessage extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime'];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function scopeSupport(Builder $query): Builder
    {
        return $query->whereNull('parent_id')->whereNull('booking_id');
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }

    public function scopeSupportFor(Builder $query, int $userId): Builder
    {
        return $query->support()->where(fn ($owner) => $owner
            ->where('recipient_id', $userId)
            ->orWhere(fn ($original) => $original->whereNull('recipient_id')->where('sender_id', $userId)));
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('id');
    }

    public function latestReply(): HasOne
    {
        return $this->hasOne(self::class, 'parent_id')->latestOfMany();
    }

    public function scopeThreads(Builder $query): Builder
    {
        return $query->whereNull('parent_id')->with('sender', 'recipient', 'latestReply')
            ->withMax('replies as latest_reply_id', 'id')
            ->orderByRaw('COALESCE(latest_reply_id, id) DESC');
    }

    public function markReviewed(): bool
    {
        return (bool) static::whereKey($this->id)->where('status', 'pending')->update(['status' => 'reviewed', 'reviewed_at' => now()]);
    }
}

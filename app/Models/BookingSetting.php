<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingSetting extends Model
{
    public const BOOKING_POLICY_ID = 1;

    public $incrementing = false;

    public $timestamps = false;

    public static function setDepositPercentage(int $percentage): void
    {
        static::query()->upsert([
            ['id' => self::BOOKING_POLICY_ID, 'deposit_percentage' => $percentage],
        ], ['id'], ['deposit_percentage']);
    }

    protected function casts(): array
    {
        return ['deposit_percentage' => 'integer'];
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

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

    public static function depositPercentage(bool $lock = false): ?int
    {
        $settings = static::query();
        if ($lock) {
            $settings->sharedLock();
        }

        return $settings->find(self::BOOKING_POLICY_ID)?->deposit_percentage;
    }

    public static function depositForPrice(string $price, bool $lock = false): ?float
    {
        $percentage = self::depositPercentage($lock);

        return $percentage === null ? null : round((float) $price * $percentage / 100, 2);
    }

    public static function rapidFee(): string
    {
        return DB::table('rapid_repair_settings')->where('id', self::BOOKING_POLICY_ID)->value('fee') ?? '0.00';
    }

    public static function setRapidFee(string $fee): void
    {
        DB::table('rapid_repair_settings')->upsert([
            ['id' => self::BOOKING_POLICY_ID, 'fee' => $fee],
        ], ['id'], ['fee']);
    }

    protected function casts(): array
    {
        return ['deposit_percentage' => 'integer'];
    }
}

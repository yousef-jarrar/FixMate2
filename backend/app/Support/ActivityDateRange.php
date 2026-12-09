<?php

namespace App\Support;

use App\Models\Booking;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

final class ActivityDateRange
{
    public static function rules(Request $request): array
    {
        return [
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', ...($request->filled('from') ? ['after_or_equal:from'] : [])],
        ];
    }

    public static function apply(Builder $query, array $filters): void
    {
        if (isset($filters['from'])) {
            $query->where('created_at', '>=', self::localDay($filters['from'])->utc());
        }

        if (isset($filters['to'])) {
            $query->where('created_at', '<', self::localDay($filters['to'])->addDay()->utc());
        }
    }

    private static function localDay(string $date): CarbonImmutable
    {
        return CarbonImmutable::parse($date, Booking::SCHEDULE_TIMEZONE)->startOfDay();
    }
}

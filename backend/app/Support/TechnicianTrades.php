<?php

namespace App\Support;

class TechnicianTrades
{
    public static function options(): array
    {
        return collect(config('technician_trades'))->map(fn (array $trade, string $key) => [
            'value' => $key,
            'label' => $trade[app()->isLocale('ar') ? 1 : 0],
        ])->values()->all();
    }

    public static function key(string $value): ?string
    {
        $normalized = self::normalize($value);
        foreach (array_keys(config('technician_trades')) as $key) {
            if (in_array($normalized, array_map(self::normalize(...), self::values($key)), true)) {
                return $key;
            }
        }

        return null;
    }

    public static function label(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $key = self::key($value);

        return $key === null ? __($value) : config('technician_trades')[$key][app()->isLocale('ar') ? 1 : 0];
    }

    public static function values(string $key): array
    {
        [$english, $arabic, $aliases] = config('technician_trades')[$key];

        return [$key, $english, $arabic, ...$aliases];
    }

    private static function normalize(string $value): string
    {
        return mb_strtolower(trim(preg_replace('/[\p{M}ـ]/u', '', $value)));
    }
}

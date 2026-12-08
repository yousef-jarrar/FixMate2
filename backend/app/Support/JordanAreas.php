<?php

namespace App\Support;

class JordanAreas
{
    public static function cities(): array
    {
        return array_map(fn (array $region) => $region[0], config('jordan_areas'));
    }

    public static function names(): array
    {
        $names = [];
        foreach (config('jordan_areas') as $ar => [$en, $districts]) {
            $names += [$ar => $en] + $districts;
        }

        return $names;
    }

    public static function labels(array $areas): array
    {
        $names = self::names();
        $labels = app()->isLocale('en') ? $names : array_flip($names);

        return array_map(fn (string $area) => $labels[$area] ?? $area, $areas);
    }

    public static function covering(string $area): array
    {
        $options = self::names();
        $parts = preg_split('/\s*[,،]\s*/u', trim($area));
        $values = [$area];
        $normalized = array_map(mb_strtolower(...), $parts);
        foreach ($parts as $part) {
            $values[] = $part;
            if (isset($options[$part])) {
                $values[] = $options[$part];
            }
        }
        foreach (config('jordan_areas') as $governorate => [$english, $districts]) {
            if (in_array(mb_strtolower($english), $normalized, true)) {
                $values[] = $governorate;
            }
            foreach ($districts as $district => $translation) {
                if (in_array(mb_strtolower($district), $normalized, true) || in_array(mb_strtolower($translation), $normalized, true)) {
                    array_push($values, $district, $translation, $governorate, $english);
                }
            }
        }

        return array_values(array_unique($values));
    }
}

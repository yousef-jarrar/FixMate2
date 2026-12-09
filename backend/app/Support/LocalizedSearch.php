<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

final class LocalizedSearch
{
    private array $keys = [];

    public function __construct(private string $term, array $locales = ['en'])
    {
        if ($term === '') {
            return;
        }

        // Stored demo labels and catalog labels with an existing translation are searchable by either name.
        $needle = Str::lower($term);
        foreach ($locales as $locale) {
            $dictionary = app('translation.loader')->load($locale, '*', '*');
            $this->keys = array_merge($this->keys, array_keys(array_filter($dictionary, fn ($value) => is_string($value)
                && str_contains(Str::lower($value), $needle))));
        }
        $this->keys = array_values(array_unique($this->keys));
    }

    public static function bookingId(string $term): ?string
    {
        $digits = strtr($term, [
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);

        return preg_match('/\A(?:booking\s*|الحجز\s+رقم\s+|حجز\s+)?#?([0-9]{1,19})\z/iu', $digits, $match) ? $match[1] : null;
    }

    public function where(Builder $query, string $column): Builder
    {
        return $query->where(fn (Builder $labels) => $labels
            ->where($column, 'like', '%'.$this->term.'%')
            ->when($this->keys !== [], fn (Builder $matches) => $matches->orWhereIn($column, $this->keys)));
    }
}

<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

final class LocalizedSearch
{
    private array $keys = [];

    public function __construct(private string $term)
    {
        if ($term === '' || ! app()->isLocale('en')) {
            return;
        }

        // Stored demo labels and catalog labels with an existing translation are searchable by either name.
        $dictionary = app('translation.loader')->load('en', '*', '*');
        $this->keys = array_keys(array_filter($dictionary, fn ($value) => is_string($value)
            && str_contains(Str::lower($value), Str::lower($term))));
    }

    public function where(Builder $query, string $column): Builder
    {
        return $query->where(fn (Builder $labels) => $labels
            ->where($column, 'like', '%'.$this->term.'%')
            ->when($this->keys !== [], fn (Builder $matches) => $matches->orWhereIn($column, $this->keys)));
    }
}

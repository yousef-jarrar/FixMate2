<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    protected $fillable = ['name', 'description', 'image'];

    protected $hidden = ['active_name'];

    protected function casts(): array
    {
        return ['is_deleted' => 'boolean'];
    }

    public function scopeActive(Builder $query): void
    {
        $query->where('is_deleted', false);
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }
}

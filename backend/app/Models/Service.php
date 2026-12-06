<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Service extends Model
{
    protected $fillable = ['name', 'description', 'category_id', 'image'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'is_deleted' => 'boolean'];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function vendorOffers(): HasMany
    {
        return $this->hasMany(VendorService::class);
    }

    public function scopePublishable(Builder $query): Builder
    {
        return $query->where('approval_status', 'approved')
            ->where('is_active', true)
            ->where('is_deleted', false);
    }
}

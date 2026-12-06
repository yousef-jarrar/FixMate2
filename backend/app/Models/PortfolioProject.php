<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PortfolioProject extends Model
{
    public function images(): HasMany
    {
        return $this->hasMany(PortfolioImage::class, 'project_id');
    }
}

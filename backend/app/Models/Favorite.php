<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Favorite extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['customer_id', 'vendor_service_id'];

    public function offer(): BelongsTo
    {
        return $this->belongsTo(VendorService::class, 'vendor_service_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorProfile extends Model
{
    protected $hidden = ['national_number', 'work_permit_path', 'country_of_origin'];

    protected function casts(): array
    {
        return ['applied_at' => 'datetime', 'permit_expiry_date' => 'date', 'national_number' => 'encrypted', 'service_areas' => 'array'];
    }

    public function readableNationalNumber(): ?string
    {
        try {
            return $this->national_number;
        } catch (DecryptException) {
            return null;
        }
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

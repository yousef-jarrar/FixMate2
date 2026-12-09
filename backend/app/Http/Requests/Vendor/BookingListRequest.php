<?php

namespace App\Http\Requests\Vendor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BookingListRequest extends FormRequest
{
    public const STATUSES = [
        'pending', 'awaiting_payment', 'confirmed', 'paid', 'in_progress', 'awaiting_balance',
        'completed', 'cancelled', 'rejected', 'expired', 'objection_pending', 'refunded', 'closed',
    ];

    public function rules(): array
    {
        return [
            'view' => ['nullable', 'in:current,past'],
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(self::STATUSES)],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', ...($this->filled('from') ? ['after_or_equal:from'] : [])],
        ];
    }
}

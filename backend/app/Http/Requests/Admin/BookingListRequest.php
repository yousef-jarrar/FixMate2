<?php

namespace App\Http\Requests\Admin;

use App\Services\Admin\AdminBookingPages;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BookingListRequest extends FormRequest
{
    public function rules(): array
    {
        $rules = [
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(array_keys(AdminBookingPages::STATUSES))],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'archived' => ['sometimes', 'boolean'],
            'full' => ['sometimes', 'boolean'],
        ];

        if ($this->filled('from')) {
            $rules['to'][] = 'after_or_equal:from';
        }

        return $rules;
    }
}

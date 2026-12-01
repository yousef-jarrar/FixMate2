<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class TechnicianApplicationListRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:pending,approved,rejected,reviewed'],
            'work_type' => ['nullable', 'string', 'max:255'],
            'experience_from' => ['nullable', 'integer', 'min:0'],
            'experience_to' => ['nullable', 'integer', 'min:0', ...($this->filled('experience_from') ? ['gte:experience_from'] : [])],
            'applied_from' => ['nullable', 'date_format:Y-m-d'],
            'applied_to' => ['nullable', 'date_format:Y-m-d', ...($this->filled('applied_from') ? ['after_or_equal:applied_from'] : [])],
            'permit_from' => ['nullable', 'date_format:Y-m-d'],
            'permit_to' => ['nullable', 'date_format:Y-m-d', ...($this->filled('permit_from') ? ['after_or_equal:permit_from'] : [])],
        ];
    }
}

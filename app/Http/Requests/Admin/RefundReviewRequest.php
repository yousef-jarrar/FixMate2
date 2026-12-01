<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class RefundReviewRequest extends FormRequest
{
    public function rules(): array
    {
        return $this->isMethod('GET')
            ? ['search' => ['nullable', 'string', 'max:255'], 'status' => ['nullable', 'in:pending,accepted,rejected']]
            : ['decision' => ['required', 'in:accepted,rejected']];
    }
}

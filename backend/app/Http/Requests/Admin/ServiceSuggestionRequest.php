<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ServiceSuggestionRequest extends FormRequest
{
    public function rules(): array
    {
        return $this->isMethod('GET')
            ? ['search' => ['nullable', 'string'], 'status' => ['nullable', 'in:pending,approved,rejected,withdrawn']]
            : ['decision' => ['required', 'in:active,rejected'], 'rejection_reason' => ['nullable', 'required_if:decision,rejected', 'string', 'max:500']];
    }
}

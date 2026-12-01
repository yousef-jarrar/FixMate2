<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserListRequest extends FormRequest
{
    private const OPTIONS = [
        'role' => ['customer', 'vendor', 'admin'],
        'gender' => ['male', 'female'],
        'status' => ['active', 'inactive'],
    ];

    protected function prepareForValidation(): void
    {
        foreach (self::OPTIONS as $filter => $options) {
            if (! in_array($this->input($filter), $options, true)) {
                $this->merge([$filter => null]);
            }
        }
    }

    public function rules(): array
    {
        return ['search' => ['nullable', 'string']]
            + array_map(fn (array $options) => ['nullable', Rule::in($options)], self::OPTIONS);
    }
}

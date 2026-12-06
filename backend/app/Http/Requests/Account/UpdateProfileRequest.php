<?php

namespace App\Http\Requests\Account;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function rules(): array
    {
        $email = $this->input('email');
        $emailChanged = is_string($email) && strcasecmp($email, $this->user()->email) !== 0;

        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($this->user()->id)],
            'current_password' => $emailChanged ? ['required', 'string', 'current_password:web'] : ['nullable', 'string'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9]{7,15}$/'],
            'location' => ['required', 'string', 'max:100'],
            'area' => [$this->user()->role === 'vendor' ? 'nullable' : 'required', 'string', 'max:100'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }
}

<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Account\StoreTechnicianApplicationRequest;
use App\Models\User;
use App\Support\JordanAreas;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        if (is_string($email)) {
            $this->merge(['email' => mb_strtolower(trim($email))]);
        }
        $location = $this->input('location');
        if (is_string($location)) {
            $city = array_search($location, JordanAreas::cities(), true);
            if ($city !== false) {
                $this->merge(['location' => $city]);
            }
        }
    }

    public function rules(): array
    {
        $rules = [
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique(User::class)],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9]{7,15}$/'],
            'location' => ['required', 'string', Rule::in(array_keys(JordanAreas::cities()))],
            'area' => ['nullable', 'string', 'max:100'],
            'gender' => ['required', Rule::in(['male', 'female'])],
            'account_type' => ['nullable', Rule::in(['customer', 'technician'])],
            'password' => ['bail', 'required', 'string', 'min:8', 'confirmed', function (string $attribute, string $value, Closure $fail) {
                if (strlen($value) > 72 || str_contains($value, "\0")) {
                    $fail('Choose a password no longer than 72 bytes and without null characters.');
                }
            }],
        ];

        if ($this->input('account_type') === 'technician') {
            $fields = StoreTechnicianApplicationRequest::applicationRules('application.', requireCountry: true);
            $rules['application'] = ['required', 'array:'.implode(',', array_keys($fields))];
            foreach ($fields as $field => $fieldRules) {
                $rules['application.'.$field] = $fieldRules;
            }
        }

        return $rules;
    }
}

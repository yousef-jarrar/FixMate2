<?php

namespace App\Http\Requests\Vendor;

use Illuminate\Foundation\Http\FormRequest;

class VendorServiceRequest extends FormRequest
{
    public function rules(): array
    {
        $rules = $this->offerRules();

        if ($this->isMethod('PATCH')) {
            return array_map(fn (array $fieldRules) => ['sometimes', ...$fieldRules], $rules);
        }

        return ['service_id' => ['required', 'integer', 'min:1']] + $rules;
    }

    protected function offerRules(bool $allFieldsRequired = false): array
    {
        $optional = $allFieldsRequired ? 'required' : 'nullable';

        return [
            'price' => ['required', 'numeric', 'decimal:0,2', 'between:0.01,99999999.99'],
            'description' => ['required', 'string', 'max:3000'],
            'duration_minutes' => [$optional, 'integer', 'between:5,1440'],
            'image' => [$optional, 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }
}

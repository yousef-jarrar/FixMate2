<?php

namespace App\Http\Requests\Vendor;

use Illuminate\Validation\Rule;

class SuggestServiceRequest extends VendorServiceRequest
{
    public function rules(): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where('is_deleted', false)],
        ] + $this->offerRules(allFieldsRequired: true);

        if ($this->isMethod('PATCH')) {
            $rules['image'][0] = 'nullable';
        }

        return $rules;
    }
}

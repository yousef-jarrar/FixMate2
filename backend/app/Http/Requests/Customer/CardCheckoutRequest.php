<?php

namespace App\Http\Requests\Customer;

use Illuminate\Foundation\Http\FormRequest;

class CardCheckoutRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $cardNumber = $this->input('card_number');
        if (is_string($cardNumber)) {
            $this->merge(['card_number' => preg_replace('/\s+/', '', $cardNumber)]);
        }
    }

    public function rules(): array
    {
        return [
            'phase' => ['required', 'in:deposit,balance'],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'card_name' => ['required', 'string', 'max:100'],
            'card_number' => ['required', 'string', 'in:4242424242424242'],
        ];
    }
}

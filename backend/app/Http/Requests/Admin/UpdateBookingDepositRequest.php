<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateBookingDepositRequest extends FormRequest
{
    public function rules(): array
    {
        return ['deposit_percentage' => ['required', 'integer', 'between:1,100']];
    }
}

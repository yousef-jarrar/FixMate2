<?php

namespace App\Http\Requests\Customer;

class ReplaceBookingRequest extends BookingDateRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'offer_id' => ['required', 'integer', 'min:1'],
            'availability_id' => ['required', 'integer', 'min:1'],
            'start_time' => ['required', 'date_format:H:i:s'],
            'quoted_price' => ['required', 'numeric', 'min:0', 'decimal:0,2'],
            'quoted_duration' => ['required', 'integer', 'min:1'],
            'replacement_summary' => ['required', 'string', 'max:1000'],
        ];
    }
}

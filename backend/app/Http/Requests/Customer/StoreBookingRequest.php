<?php

namespace App\Http\Requests\Customer;

class StoreBookingRequest extends BookingDateRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'availability_id' => ['required_with:start_time', 'integer', 'min:1'],
            'start_time' => ['required_with:availability_id', 'date_format:H:i:s'],
            'quoted_price' => ['required', 'numeric', 'min:0', 'decimal:0,2'],
            'quoted_duration' => ['required_with:start_time', 'integer', 'min:1'],
            'visit_area' => ['required', 'string', 'max:100'],
            'visit_notes' => ['nullable', 'string', 'max:255'],
            'visit_latitude' => ['required_with:visit_longitude', 'nullable', 'numeric', 'between:-90,90'],
            'visit_longitude' => ['required_with:visit_latitude', 'nullable', 'numeric', 'between:-180,180'],
        ];
    }
}

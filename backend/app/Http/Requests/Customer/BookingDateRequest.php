<?php

namespace App\Http\Requests\Customer;

use App\Models\Booking;
use App\Services\Customer\CustomerSchedule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BookingDateRequest extends FormRequest
{
    public function rules(): array
    {
        $today = now(Booking::SCHEDULE_TIMEZONE);

        return [
            'date' => ['required', Rule::date()->format('Y-m-d')->afterOrEqual($today->toDateString())
                ->beforeOrEqual($today->copy()->addDays(CustomerSchedule::DAYS_AHEAD)->toDateString())],
        ];
    }
}

<?php

namespace App\Http\Requests\Account;

use App\Models\Booking;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;

class StoreTechnicianApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->role === 'customer';
    }

    public function rules(): array
    {
        return self::applicationRules();
    }

    public static function applicationRules(string $prefix = '', bool $requireCountry = false): array
    {
        return [
            'work_type' => ['required', 'string', 'max:255'],
            'experience_years' => ['required', 'integer', 'between:0,80'],
            'bio' => ['required', 'string', 'max:2000'],
            'nationality' => ['required', Rule::in(['jordanian', 'non_jordanian'])],
            'national_number' => ['exclude_unless:'.$prefix.'nationality,jordanian', 'required', 'string', 'regex:/\A[0-9]{10}\z/'],
            'country_of_origin' => ['exclude_unless:'.$prefix.'nationality,non_jordanian', $requireCountry ? 'required' : 'nullable', 'string', 'max:100'],
            'work_permit' => ['exclude_unless:'.$prefix.'nationality,non_jordanian', 'required', File::types(['pdf', 'jpg', 'jpeg', 'png'])->max('5mb')],
            'permit_expiry_date' => ['exclude_unless:'.$prefix.'nationality,non_jordanian', 'required', 'date_format:Y-m-d',
                'after_or_equal:'.now(Booking::SCHEDULE_TIMEZONE)->toDateString()],
        ];
    }
}

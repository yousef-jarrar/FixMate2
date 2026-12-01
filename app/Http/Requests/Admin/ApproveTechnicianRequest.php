<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ApproveTechnicianRequest extends FormRequest
{
    public function rules(): array
    {
        return ['permit_reviewed' => ['sometimes', 'accepted']];
    }
}

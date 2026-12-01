<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ServiceCatalogRequest extends FormRequest
{
    public function rules(): array
    {
        if ($this->isMethod('GET')) {
            return ['search' => ['nullable', 'string'], 'category_id' => ['nullable', 'integer'], 'status' => ['nullable', 'in:active,inactive']];
        }

        $service = $this->route('service');
        abort_if($service?->is_deleted, 404);
        if ($this->routeIs('api.admin.services.status')) {
            return ['is_active' => ['required', 'boolean']];
        }

        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where('is_deleted', false)],
            'image' => [$service ? 'nullable' : 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }
}

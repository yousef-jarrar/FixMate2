<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveCategoryRequest extends FormRequest
{
    public const DUPLICATE_NAME = 'يوجد قسم آخر بنفس الاسم.';

    public function rules(): array
    {
        $category = $this->route('category');
        abort_if($category?->is_deleted, 404);
        $unique = Rule::unique('categories', 'name')->where('is_deleted', false);
        if ($category) {
            $unique->ignore($category);
        }

        return [
            'name' => ['required', 'string', 'max:255', $unique],
            'description' => ['required', 'string', 'max:1000'],
            'image' => [$category ? 'nullable' : 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => __('اسم القسم مطلوب.'),
            'name.max' => __('اسم القسم يجب ألا يزيد عن 255 حرفاً.'),
            'name.unique' => __(self::DUPLICATE_NAME),
            'description.required' => __('وصف القسم مطلوب.'),
            'description.max' => __('وصف القسم يجب ألا يزيد عن 1000 حرف.'),
            'image.required' => __('صورة القسم مطلوبة.'),
            'image.image' => __('الملف المختار يجب أن يكون صورة.'),
            'image.mimes' => __('الصور المسموحة: JPG أو PNG أو WEBP.'),
            'image.max' => __('حجم الصورة يجب ألا يزيد عن 2 ميغابايت.'),
        ];
    }
}

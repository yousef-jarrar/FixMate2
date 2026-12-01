<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategorySearchRequest;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\Category;
use App\Services\Admin\CategoryDirectory;
use App\Services\Admin\SaveCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class CategoryController extends Controller
{
    public function index(CategorySearchRequest $request, CategoryDirectory $directory): JsonResponse
    {
        $data = $directory->pageData($request->validated('q'));
        $payload = $data['categories']->toArray();
        $data['categories']->withPath(route('admin.categories'));

        return AdminPageResponse::page('pages.admin.catalog.categories.results', $data, $payload);
    }

    public function store(SaveCategoryRequest $request, SaveCategory $action): JsonResponse
    {
        $category = $action->save($request->validated())->refresh();
        if ($request->hasSession()) {
            $request->session()->flash('success', __('تمت إضافة القسم بنجاح.'));
        }

        return AdminPageResponse::json(['data' => $category], 201);
    }

    public function update(SaveCategoryRequest $request, Category $category, SaveCategory $action): JsonResponse
    {
        $category = $action->save($request->validated(), $category);
        if ($request->hasSession()) {
            $request->session()->flash('success', __('تم تعديل القسم بنجاح.'));
        }

        return AdminPageResponse::json(['data' => $category]);
    }

    public function destroy(Category $category, SaveCategory $action): Response
    {
        $action->archive($category);

        return response()->noContent();
    }
}

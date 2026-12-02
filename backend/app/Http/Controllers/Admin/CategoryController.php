<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategorySearchRequest;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Http\Resources\Admin\CategoryResource;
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
        $categories = $data['categories'];
        $rows = $categories->getCollection()->map(fn (Category $category) => CategoryResource::make($category)->resolve($request) + [
            'image_url' => $data['imageUrls'][$category->id],
        ]);

        return AdminPageResponse::listing($categories, $rows, ['total_categories' => $data['totalCategories']]);
    }

    public function store(SaveCategoryRequest $request, SaveCategory $action): JsonResponse
    {
        $category = $action->save($request->validated())->refresh();

        return AdminPageResponse::json(['data' => $category], 201);
    }

    public function update(SaveCategoryRequest $request, Category $category, SaveCategory $action): JsonResponse
    {
        $category = $action->save($request->validated(), $category);

        return AdminPageResponse::json(['data' => $category]);
    }

    public function destroy(Category $category, SaveCategory $action): Response
    {
        $action->archive($category);

        return response()->noContent();
    }
}

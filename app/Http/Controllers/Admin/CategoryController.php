<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategorySearchRequest;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Models\Category;
use App\Services\Admin\CategoryDirectory;
use App\Services\Admin\SaveCategory;
use App\Services\SiteImages;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class CategoryController extends Controller
{
    public function index(CategorySearchRequest $request, CategoryDirectory $directory): View
    {
        return view('pages.admin.catalog.categories.index', $directory->pageData($request->validated('q')));
    }

    public function create(): View
    {
        return view('pages.admin.catalog.categories.form', ['category' => null]);
    }

    public function edit(Category $category, SiteImages $images): View
    {
        abort_if($category->is_deleted, 404);

        return view('pages.admin.catalog.categories.form', ['category' => $category, 'imageUrl' => $images->categoryUrl($category)]);
    }

    public function store(SaveCategoryRequest $request, SaveCategory $action): RedirectResponse
    {
        $action->save($request->validated());

        return $this->completed(__('تمت إضافة القسم بنجاح.'));
    }

    public function update(SaveCategoryRequest $request, Category $category, SaveCategory $action): RedirectResponse
    {
        $action->save($request->validated(), $category);

        return $this->completed(__('تم تعديل القسم بنجاح.'));
    }

    public function destroy(Category $category, SaveCategory $action): RedirectResponse
    {
        $action->archive($category);

        return $this->completed(__('تم حذف القسم :name بنجاح.', ['name' => $category->name]));
    }

    private function completed(string $message): RedirectResponse
    {
        return redirect()->route('admin.categories')->with('success', $message);
    }
}

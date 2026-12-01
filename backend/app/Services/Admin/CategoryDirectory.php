<?php

namespace App\Services\Admin;

use App\Models\Category;
use App\Services\SiteImages;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;

class CategoryDirectory
{
    public function __construct(private SiteImages $images) {}

    public function pageData(?string $query): array
    {
        $search = trim($query ?? '');
        $categories = Category::active()->withCount([
            'services' => fn (Builder $services) => $services->where('is_deleted', false)->where('is_active', true),
        ])->when($search !== '', fn (Builder $categories) => (new LocalizedSearch($search))->where($categories, 'name'))
            ->latest('id')->paginate(10)->appends($search !== '' ? ['q' => $search] : []);

        return [
            'categories' => $categories,
            'search' => $search,
            'totalCategories' => $search === '' ? $categories->total() : Category::active()->count(),
            'imageUrls' => $categories->getCollection()->mapWithKeys(fn (Category $category) => [$category->id => $this->images->categoryUrl($category)]),
        ];
    }
}

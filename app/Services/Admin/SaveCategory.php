<?php

namespace App\Services\Admin;

use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Models\Category;
use App\Services\SiteImages;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class SaveCategory
{
    public function __construct(private SiteImages $images) {}

    public function save(array $attributes, ?Category $category = null): Category
    {
        $file = $attributes['image'] ?? null;
        unset($attributes['image']);
        $image = $file ? $this->images->store($file, 'categories') : null;

        try {
            return DB::transaction(function () use ($attributes, $category, $image) {
                $record = $category ? Category::active()->lockForUpdate()->findOrFail($category->id) : new Category;
                $previous = $record->image;
                $record->fill($attributes);
                if ($image !== null) {
                    $record->image = $image;
                }
                $record->save();

                if ($image && $previous) {
                    DB::afterCommit(function () use ($previous) {
                        try {
                            $local = $this->images->localPath($previous, 'categories');
                            $references = $local ? [$local, 'storage/'.$local, '/'.$local, '/storage/'.$local] : [$previous];
                            if (! Category::whereIn('image', $references)->exists()) {
                                $this->images->delete($previous, 'categories');
                            }
                        } catch (Throwable $exception) {
                            report($exception);
                        }
                    });
                }

                return $record;
            });
        } catch (Throwable $exception) {
            if ($image !== null) {
                $this->images->delete($image, 'categories');
            }
            if ($exception instanceof UniqueConstraintViolationException && str_contains($exception->getMessage(), 'categories_active_name_unique')) {
                throw ValidationException::withMessages(['name' => __(SaveCategoryRequest::DUPLICATE_NAME)]);
            }

            throw $exception;
        }
    }

    public function archive(Category $category): void
    {
        abort_unless(Category::active()->whereKey($category->id)->update(['is_deleted' => true]), 404);
    }
}

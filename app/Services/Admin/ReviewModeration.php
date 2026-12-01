<?php

namespace App\Services\Admin;

use App\Models\Review;
use Illuminate\Support\Facades\DB;

class ReviewModeration
{
    public function pageData(): array
    {
        return ['reviews' => Review::with(['reviewer', 'reviewedUser', 'booking'])->latest('created_at')->latest('id')->paginate(15)];
    }

    public function setVisibility(string $id, ?bool $active = null): string
    {
        $status = DB::transaction(function () use ($id, $active) {
            $review = Review::query()->lockForUpdate()->findOrFail($id);
            $review->is_active = $active ?? ! $review->is_active;
            $review->save();

            return $review->is_active;
        });

        return __($status ? 'تم تفعيل التقييم بنجاح.' : 'تم إخفاء التقييم عن العامة.');
    }

    public function delete(string $id): string
    {
        Review::findOrFail($id)->delete();

        return __('تم حذف التقييم بنجاح.');
    }
}

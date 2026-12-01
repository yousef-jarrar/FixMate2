<?php

namespace App\Services\Admin;

use App\Models\Booking;
use Illuminate\Database\Eloquent\Builder;

class CancellationHistory
{
    public function pageData(): array
    {
        return ['cancellations' => $this->query()->with(['customer', 'cancelledByUser'])->latest('cancelled_at')->latest('id')->paginate(10)];
    }

    public function archive(string $id): string
    {
        $this->query()->findOrFail($id)->delete();

        return __('تم حذف سجل الإلغاء بنجاح.');
    }

    private function query(): Builder
    {
        return Booking::query()->where(fn (Builder $query) => $query->whereNotNull('cancelled_at')->orWhere('status', 'cancelled'));
    }
}

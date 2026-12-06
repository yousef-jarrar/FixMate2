<?php

namespace App\Services\Admin;

use App\Models\VendorProfile;
use App\Services\PrivateDocuments;
use App\Support\TechnicianTrades;
use Illuminate\Database\Eloquent\Builder;

class TechnicianApplicationList
{
    public function __construct(private PrivateDocuments $permits) {}

    public function pageData(array $filters): array
    {
        $query = VendorProfile::with('user:id,first_name,last_name');
        $search = trim($filters['search'] ?? '');
        if ($search !== '') {
            $words = preg_split('/\s+/u', $search, -1, PREG_SPLIT_NO_EMPTY);
            $query->where(fn (Builder $rows) => $rows->where('bio', 'like', '%'.$search.'%')
                ->orWhereHas('user', function (Builder $users) use ($words) {
                    foreach ($words as $word) {
                        $pattern = '%'.$word.'%';
                        $users->where(fn (Builder $match) => $match->where('first_name', 'like', $pattern)
                            ->orWhere('last_name', 'like', $pattern)->orWhere('email', 'like', $pattern));
                    }
                }));
        }

        if ($status = $filters['status'] ?? null) {
            $query->whereIn('application_status', $status === 'reviewed' ? ['approved', 'rejected'] : [$status]);
        }
        if (isset($filters['work_type'])) {
            $trade = TechnicianTrades::key($filters['work_type']);
            $query->whereIn('work_type', $trade === null ? [$filters['work_type']] : TechnicianTrades::values($trade));
        }

        foreach (['applied' => 'applied_at', 'permit' => 'permit_expiry_date', 'experience' => 'experience_years'] as $filter => $column) {
            foreach (['from' => '>=', 'to' => '<='] as $bound => $operator) {
                if (isset($filters[$filter.'_'.$bound])) {
                    $value = $filters[$filter.'_'.$bound];
                    $filter === 'applied' ? $query->whereDate($column, $operator, $value) : $query->where($column, $operator, $value);
                }
            }
        }

        $applications = $query->orderByRaw("CASE WHEN application_status = 'pending' THEN 0 ELSE 1 END")
            ->orderByRaw("CASE WHEN application_status = 'pending' THEN COALESCE(applied_at, created_at) ELSE updated_at END DESC")
            ->latest('id')->paginate(5)->appends($filters);

        return [
            'applications' => $applications,
            'workTypes' => [...TechnicianTrades::options(), ...VendorProfile::where('work_type', '!=', '')
                ->distinct()->orderBy('work_type')->pluck('work_type')
                ->reject(fn (string $value) => TechnicianTrades::key($value) !== null)
                ->map(fn (string $value) => ['value' => $value, 'label' => __($value)])->all()],
        ];
    }

    public function permitAvailable(VendorProfile $application): bool
    {
        return $application->nationality !== 'jordanian' && $this->permits->exists($application->work_permit_path, 'vendor-permits');
    }
}

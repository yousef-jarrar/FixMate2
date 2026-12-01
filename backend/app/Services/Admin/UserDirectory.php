<?php

namespace App\Services\Admin;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;

class UserDirectory
{
    public function pageData(array $filters): array
    {
        $query = User::query()->select(['id', 'first_name', 'last_name', 'email', 'gender', 'role', 'status', 'created_at', 'updated_at']);
        $search = trim($filters['search'] ?? '');
        if ($search !== '') {
            $pattern = '%'.$search.'%';
            $query->where(fn (Builder $users) => $users->where('first_name', 'like', $pattern)
                ->orWhere('last_name', 'like', $pattern)
                ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", [$pattern])
                ->orWhere('email', 'like', $pattern));
        }

        foreach (array_filter(Arr::only($filters, ['role', 'gender', 'status'])) as $field => $value) {
            $query->where($field, $value);
        }

        return [
            'users' => $query->latest('id')->paginate(5)->withPath(route('admin.admin.Users'))->appends($filters),
            'filters' => $filters,
        ];
    }
}

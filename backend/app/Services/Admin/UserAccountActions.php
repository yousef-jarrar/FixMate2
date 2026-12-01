<?php

namespace App\Services\Admin;

use App\Models\Service;
use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\DB;

class UserAccountActions
{
    public function updateStatus(User $actor, User $target, ?string $status = null): Response
    {
        if ($actor->is($target)) {
            return Response::deny('لا يمكنك تعطيل حسابك الشخصي.');
        }

        return DB::transaction(function () use ($target, $status) {
            $account = User::query()->lockForUpdate()->findOrFail($target->id);
            $account->status = $status ?? ($account->status === 'active' ? 'inactive' : 'active');
            $account->save();

            return Response::allow($account->status === 'active' ? 'تم تفعيل المستخدم بنجاح.' : 'تم تعطيل المستخدم بنجاح.');
        });
    }

    public function delete(User $actor, User $target): Response
    {
        if ($actor->is($target)) {
            return Response::deny('لا يمكنك حذف حسابك.');
        }

        return DB::transaction(function () use ($target) {
            $account = User::query()->lockForUpdate()->findOrFail($target->id);
            if ($account->role === 'admin') {
                return Response::deny('لا يمكن حذف حساب الأدمن.');
            }

            Service::where('suggested_by', $account->id)->update(['suggested_by' => null]);
            $account->delete();

            return Response::allow('تم حذف المستخدم نهائيًا بنجاح.');
        });
    }
}

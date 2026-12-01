<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Requests\Admin\UserListRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\User;
use App\Services\Admin\UserAccountActions;
use App\Services\Admin\UserDirectory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class UserController extends Controller
{
    public function index(UserListRequest $request, UserDirectory $directory): JsonResponse
    {
        $data = $directory->pageData($request->validated());
        $users = $data['users'];

        return AdminPageResponse::page('pages.admin.users.index', $data, [
            'data' => $users->getCollection()->map(fn (User $user) => Arr::only($user->getAttributes(), ['id', 'role', 'status', 'created_at', 'updated_at'])),
            'pagination' => AdminPageResponse::pagination($users),
        ]);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user, UserAccountActions $actions): JsonResponse
    {
        $result = $actions->updateStatus($request->user(), $user, $request->validated('status'));
        $payload = ['message' => __($result->message())];
        if ($result->denied()) {
            return AdminPageResponse::json($payload, 422);
        }

        return AdminPageResponse::json($payload + ['location' => url()->previous(route('admin.admin.Users'))]);
    }

    public function destroy(Request $request, User $user, UserAccountActions $actions): JsonResponse
    {
        $result = $actions->delete($request->user(), $user);
        $payload = ['message' => __($result->message())];
        if ($result->denied()) {
            return AdminPageResponse::json($payload, 422);
        }

        return AdminPageResponse::json($payload + ['location' => route('admin.admin.Users')]);
    }
}

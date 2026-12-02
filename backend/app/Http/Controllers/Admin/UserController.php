<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Requests\Admin\UserListRequest;
use App\Http\Resources\Admin\UserResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\User;
use App\Services\Admin\UserAccountActions;
use App\Services\Admin\UserDirectory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(UserListRequest $request, UserDirectory $directory): JsonResponse
    {
        $data = $directory->pageData($request->validated());
        $users = $data['users'];

        return AdminPageResponse::listing($users, UserResource::collection($users->getCollection())->resolve($request), [
            'viewer_id' => $request->user()->id,
        ]);
    }

    public function show(Request $request, User $user): JsonResponse
    {
        return AdminPageResponse::json([
            'data' => UserResource::make($user)->resolve($request) + $user->only(['phone', 'location']),
        ]);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user, UserAccountActions $actions): JsonResponse
    {
        $result = $actions->updateStatus($request->user(), $user, $request->validated('status'));
        $payload = ['message' => __($result->message())];
        if ($result->denied()) {
            return AdminPageResponse::json($payload, 422);
        }

        return AdminPageResponse::json($payload);
    }

    public function destroy(Request $request, User $user, UserAccountActions $actions): JsonResponse
    {
        $result = $actions->delete($request->user(), $user);
        $payload = ['message' => __($result->message())];
        if ($result->denied()) {
            return AdminPageResponse::json($payload, 422);
        }

        return AdminPageResponse::json($payload);
    }
}

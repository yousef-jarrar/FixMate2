<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UserListRequest;
use App\Models\User;
use App\Services\Admin\UserAccountActions;
use App\Services\Admin\UserDirectory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class UserController extends Controller
{
    public function index(UserListRequest $request, UserDirectory $directory): View
    {
        return view('pages.admin.users.index', $directory->pageData($request->validated()));
    }

    public function updateStatus(Request $request, User $user, UserAccountActions $actions): RedirectResponse
    {
        $result = $actions->updateStatus($request->user(), $user);

        return back()->with($result->allowed() ? 'success' : 'error', __($result->message()));
    }

    public function destroy(Request $request, User $user, UserAccountActions $actions): RedirectResponse
    {
        $result = $actions->delete($request->user(), $user);
        if ($result->denied()) {
            return back()->with('error', __($result->message()));
        }

        return redirect()->route('admin.admin.Users')->with('success', __($result->message()));
    }
}

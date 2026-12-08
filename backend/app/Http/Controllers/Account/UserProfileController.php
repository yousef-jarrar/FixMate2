<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class UserProfileController extends Controller
{
    public function __invoke(Request $request, int $user): View|RedirectResponse
    {
        $profile = User::findOrFail($user);
        if ($request->user()->role === 'admin') {
            return redirect()->away(config('app.frontend_url').'/admin/Users/'.$profile->id);
        }

        return view('pages.account.public-profile', ['user' => $profile]);
    }
}

<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\View\View;

class UserProfileController extends Controller
{
    public function __invoke(Request $request, int $user): View
    {
        $viewer = $request->user();
        abort_unless($viewer->status === 'active' && in_array($viewer->role, ['admin', 'vendor'], true), 403);

        return view('pages.account.public-profile', ['user' => User::findOrFail($user), 'showContact' => $viewer->role === 'admin']);
    }
}

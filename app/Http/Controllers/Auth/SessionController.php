<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class SessionController extends Controller
{
    public function create(): View
    {
        return view('auth.login');
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $guard = Auth::guard('web');
        if (! $guard->attempt($request->safe()->only(['email', 'password']) + ['status' => 'active'], $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => __('البريد الإلكتروني أو كلمة المرور غير صحيحة.')]);
        }

        $request->session()->regenerate();

        if ($guard->user()->role === 'admin') {
            $request->session()->forget('url.intended');

            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('home');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home');
    }
}

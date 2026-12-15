<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\UpdateProfile;
use Illuminate\Http\JsonResponse;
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

    public function store(LoginRequest $request): JsonResponse|RedirectResponse
    {
        $adminSignIn = $request->routeIs('admin.login.store');
        $guard = Auth::guard($adminSignIn ? 'admin' : 'web');
        $credentials = $request->safe()->only(['email', 'password']) + [
            'status' => 'active',
            'role' => $adminSignIn ? 'admin' : ['customer', 'vendor'],
        ];

        if (! $guard->attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => __('البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
            ]);
        }

        if ($adminSignIn && Auth::guard('web')->user()?->role === 'admin') {
            Auth::guard('web')->logoutCurrentDevice();
        }

        $request->session()->regenerate();
        $request->session()->forget('url.intended');

        if (! $request->expectsJson()) {
            return redirect()->away(config('app.frontend_url').($adminSignIn ? '/admin/dashboard' : '/'));
        }

        return response()->json([
            'message' => 'Login successful',
        ]);
    }

    public function destroy(Request $request): JsonResponse|RedirectResponse
    {
        Auth::guard($request->routeIs('admin.logout') ? 'admin' : 'web')->logout();

        $request->session()->regenerate(true);

        if (! $request->expectsJson()) {
            return redirect()->route('home');
        }

        return response()->json([
            'message' => 'Logout successful',
        ]);
    }

    public function user(Request $request): JsonResponse
    {
        $user = $request->user();
        $details = $user->only(['id', 'first_name', 'last_name', 'email', 'role']);
        if (in_array($user->role, ['customer', 'vendor'], true)) {
            $details['profile_photo_url'] = UpdateProfile::photoUrl($user);
        }

        return response()->json($details)
            ->header('Cache-Control', 'no-store, private');
    }
}

<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class MoveLegacyAdminSession
{
    public function handle(Request $request, Closure $next): Response
    {
        $publicGuard = Auth::guard('web');
        $legacyAdmin = $publicGuard->user();

        if ($legacyAdmin?->role === 'admin') {
            $adminGuard = Auth::guard('admin');

            if ($legacyAdmin->status === 'active' && $adminGuard->guest()) {
                $adminGuard->login($legacyAdmin, $publicGuard->viaRemember());
            }

            $publicGuard->logoutCurrentDevice();
        }

        return $next($request);
    }
}

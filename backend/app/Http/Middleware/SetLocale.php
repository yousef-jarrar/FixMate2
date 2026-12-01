<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale($request->hasSession() && $request->session()->get('locale') === 'en' ? 'en' : 'ar');

        return $next($request);
    }
}

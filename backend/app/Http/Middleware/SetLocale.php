<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $locale = $request->is('api/admin/*') ? $request->header('Accept-Language') : null;

        if (! in_array($locale, ['ar', 'en'], true)) {
            $locale = $request->hasSession() && $request->session()->get('locale') === 'en' ? 'en' : 'ar';
        }

        app()->setLocale($locale);

        return $next($request);
    }
}

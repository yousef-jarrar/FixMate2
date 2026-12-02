<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->isLocale('en') ? 'ltr' : 'rtl' }}" data-theme="light">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="icon" type="image/svg+xml" href="{{ asset('assets/fixmate/brand-icon.svg') }}">
    <title>@hasSection('title')@yield('title') | @endif{{ config('app.name') }}</title>
    <script src="{{ asset('js/fixmate-color-mode.js') }}"></script>
    @stack('styles')
    @foreach (['style.css', 'servicehub-pages.css', 'theme.css', 'fixmate-design.css'] as $stylesheet)
        <x-shared.public-stylesheet :file="$stylesheet" />
    @endforeach
    <x-shared.public-stylesheet file="fixmate-theme.css" />
</head>
<body data-page="@yield('page_id')">
    <a class="skip-content" href="#main-content">{{ __('تجاوز إلى المحتوى') }}</a>
    @include('components.navigation.navbar')

    @yield('content')

    <footer class="footer">
        <div class="container"><span>{{ config('app.name') }}</span></div>
    </footer>
</body>
</html>

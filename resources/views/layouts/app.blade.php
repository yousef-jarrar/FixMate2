@php
    $adminPage = request()->routeIs('admin.*', 'api.admin.*');
@endphp

@section('page-content')
    @if ($adminPage)
        <div class="container layout admin-shell @yield('layout_class')" @hasSection('layout_id') id="@yield('layout_id')" @endif>
            <button type="button" class="btn btn-outline admin-sidebar-toggle" data-admin-sidebar-toggle aria-controls="admin-sidebar" aria-expanded="false">
                <x-admin.action-icon name="menu" />
                {{ __('أقسام الإدارة') }}
            </button>
            @include('components.navigation.sidebars.admin')
            <main id="main-content" tabindex="-1" class="@yield('main_class')">
                @yield('content')
            </main>
        </div>
    @else
        @yield('content')
    @endif
@endsection

@if (request()->routeIs('api.admin.*'))
    @yield('page-content')
@else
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
        @if ($adminPage)
            <x-shared.public-stylesheet file="fixmate-admin.css" />
        @endif
    </head>
    <body data-page="@yield('page_id')">
        <a class="skip-content" href="#main-content">{{ __('تجاوز إلى المحتوى') }}</a>
        @if ($adminPage)
            @include('components.navigation.admin-topbar')
        @else
            @include('components.navigation.navbar')
        @endif

        @if ($adminPage)
            @php
                $routes = [
                    [route('admin.dashboard'), route('api.admin.dashboard'), 'GET', 'GET'],
                    [route('admin.dashboard.legacy'), route('api.admin.dashboard'), 'GET', 'GET'],
                    [route('admin.admin.Users'), route('api.admin.users.index'), 'GET', 'GET'],
                    [route('admin.users.toggle-status', '~param0~'), route('api.admin.users.toggle-status', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.users.destroy', '~param0~'), route('api.admin.users.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.admin-applications'), route('api.admin.applications.index'), 'GET', 'GET'],
                    [route('admin.admin-applications.approved', '~param0~'), route('api.admin.applications.approved', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.admin-applications.rejected', '~param0~'), route('api.admin.applications.rejected', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.categories'), route('api.admin.categories.index'), 'GET', 'GET'],
                    [route('admin.categories.store'), route('api.admin.categories.store'), 'POST', 'POST'],
                    [route('admin.categories.update', '~param0~'), route('api.admin.categories.update', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.categories.destroy', '~param0~'), route('api.admin.categories.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.bookings.index'), route('api.admin.bookings.index'), 'GET', 'GET'],
                    [route('admin.bookings.show', '~param0~'), route('api.admin.bookings.show', '~param0~'), 'GET', 'GET'],
                    [route('admin.bookings.destroy', '~param0~'), route('api.admin.bookings.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.booking-settings.deposit'), route('api.admin.booking-settings.deposit'), 'POST', 'PUT'],
                    [route('admin.admin-services'), route('api.admin.services.index'), 'GET', 'GET'],
                    [route('admin.addServices'), route('api.admin.services.store'), 'POST', 'POST'],
                    [route('admin.editServices', '~param0~'), route('api.admin.services.update', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.toggleServices', '~param0~'), route('api.admin.services.status', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.deleteServices', '~param0~'), route('api.admin.services.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.service-requests.index'), route('api.admin.service-requests.index'), 'GET', 'GET'],
                    [route('admin.service-requests.decide', '~param0~'), route('api.admin.service-requests.decide', '~param0~'), 'POST', 'PATCH'],
                    [route('admin.cancellations.index'), route('api.admin.cancellations.index'), 'GET', 'GET'],
                    [route('admin.cancellations.destroy', '~param0~'), route('api.admin.cancellations.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.refunds.index'), route('api.admin.refunds.index'), 'GET', 'GET'],
                    [route('admin.refunds.decide', '~param0~'), route('api.admin.refunds.decide', '~param0~'), 'POST', 'PATCH'],
                    [route('admin.payments.index'), route('api.admin.payments.index'), 'GET', 'GET'],
                    [route('admin.payments.show', '~param0~'), route('api.admin.payments.show', '~param0~'), 'GET', 'GET'],
                    [route('admin.wallet.index'), route('api.admin.wallet.index'), 'GET', 'GET'],
                    [route('admin.reviews.index'), route('api.admin.reviews.index'), 'GET', 'GET'],
                    [route('admin.reviews.update', '~param0~'), route('api.admin.reviews.update', '~param0~'), 'PUT', 'PUT'],
                    [route('admin.reviews.destroy', '~param0~'), route('api.admin.reviews.destroy', '~param0~'), 'DELETE', 'DELETE'],
                    [route('admin.messages.index'), route('api.admin.messages.index'), 'GET', 'GET'],
                    [route('admin.messages.show', '~param0~'), route('api.admin.messages.show', '~param0~'), 'GET', 'GET'],
                    [route('admin.messages.update', '~param0~'), route('api.admin.messages.update', '~param0~'), 'PATCH', 'PATCH'],
                ];
            @endphp
            <div data-admin-api-content data-admin-api-routes="{{ json_encode(array_map(fn ($route) => array_combine(['web', 'api', 'webMethod', 'apiMethod'], $route), $routes), JSON_THROW_ON_ERROR) }}">
                @yield('page-content')
            </div>
            @if (request()->routeIs('admin.bookings.show', 'admin.categories', 'admin.admin-services', 'admin.cancellations.index', 'admin.reviews.index'))
                <x-shared.confirmation-dialog />
            @endif
            @if (request()->routeIs('admin.admin-services'))
                <x-shared.confirmation-dialog id="service-status-dialog" prefix="service-status" status-field="is_active" />
            @elseif (request()->routeIs('admin.service-requests.index'))
                <x-shared.confirmation-dialog id="service-suggestion-dialog" prefix="service-suggestion" status-field="decision" :reason="true" />
            @elseif (request()->routeIs('admin.refunds.index'))
                <x-shared.confirmation-dialog id="refund-action-dialog" prefix="refund-action" status-field="decision" />
            @elseif (request()->routeIs('admin.admin.Users'))
                <x-shared.confirmation-dialog id="user-action-dialog" prefix="user-action" />
            @elseif (request()->routeIs('admin.admin-applications'))
                <x-shared.confirmation-dialog id="application-decision-dialog" prefix="application-decision" :review="true" />
            @endif
            <script src="{{ asset('js/admin/dialogs.js') }}" defer></script>
            <script src="{{ asset('js/admin/api.js') }}" defer></script>
        @else
            @yield('page-content')
        @endif

        <footer class="footer">
            <div class="container"><span>{{ config('app.name') }}</span></div>
        </footer>
    </body>
    </html>
@endif

<header class="topbar">
    <div class="container nav">
        <a class="brand" href="{{ route('home') }}">
            <x-navigation.brand-mark />
            <span class="word">{{ config('app.name') }}</span>
        </a>

        <nav class="nav-actions" aria-label="{{ __('التنقل') }}">
            @auth
                @if (auth()->user()->role === 'admin' && auth()->user()->status === 'active')
                    <a class="btn btn-outline btn-sm" href="{{ config('app.frontend_url').'/admin/dashboard' }}">{{ __('الإدارة') }}</a>
                @endif
            @endauth
            <x-navigation.language-toggle />
            <x-navigation.theme-toggle />
            @auth
                <form method="POST" action="{{ route('logout') }}">
                    @csrf
                    <button class="btn btn-outline btn-sm admin-logout" type="submit" aria-label="{{ __('تسجيل الخروج') }}" title="{{ __('تسجيل الخروج') }}">
                        <x-admin.action-icon name="logout" />
                        <span>{{ __('تسجيل الخروج') }}</span>
                    </button>
                </form>
            @endauth
        </nav>
    </div>
</header>

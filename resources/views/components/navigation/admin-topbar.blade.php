@php $admin = auth()->user(); @endphp
<header class="admin-topbar">
    <div class="admin-topbar-inner">
        <a class="admin-brand" href="{{ route('admin.dashboard') }}">
            <x-navigation.brand-mark />
            <span dir="auto">{{ config('app.name') }}</span>
        </a>

        <div class="admin-topbar-actions">
            <a class="admin-topbar-control admin-site-link" href="{{ route('home') }}" aria-label="{{ __('عرض الموقع') }}" title="{{ __('عرض الموقع') }}">
                <x-admin.action-icon name="site" />
                <span>{{ __('عرض الموقع') }}</span>
            </a>
            <x-navigation.language-toggle />
            <x-navigation.theme-toggle />
            <div class="admin-account">
                <span class="admin-avatar" aria-hidden="true">{{ mb_substr($admin->first_name, 0, 1) }}</span>
                <span class="admin-account-name" dir="auto">{{ $admin->first_name }} {{ $admin->last_name }}</span>
                <form method="POST" action="{{ route('logout') }}">
                    @csrf
                    <button class="admin-topbar-control" type="submit" aria-label="{{ __('تسجيل الخروج') }}" title="{{ __('تسجيل الخروج') }}">
                        <x-admin.action-icon name="logout" />
                    </button>
                </form>
            </div>
        </div>
    </div>
</header>

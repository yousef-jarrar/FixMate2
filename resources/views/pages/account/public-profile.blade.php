@extends('layouts.app')

@section('title', __('الملف الشخصي'))

@section('content')
    <main id="main-content" class="container page-head" tabindex="-1">
        <header class="technician-hero">
            <span class="account-avatar account-profile-avatar" aria-hidden="true">{{ mb_substr($user->first_name, 0, 1) }}{{ mb_substr($user->last_name, 0, 1) }}</span>
            <div class="technician-heading">
                <h1>{{ $user->first_name }} {{ $user->last_name }}</h1>
                <p>{{ $user->location }}</p>
            </div>
        </header>
        <section class="section">
            <div class="panel">
                <h2>{{ __('معلومات الحساب') }}</h2>
                <dl class="booking-details">
                    <dt>{{ __('نوع الحساب') }}</dt>
                    <dd>{{ __(['admin' => 'أدمن', 'vendor' => 'فني', 'customer' => 'عميل'][$user->role] ?? $user->role) }}</dd>
                    <dt>{{ __('الحالة') }}</dt>
                    <dd>{{ __(['active' => 'فعال', 'inactive' => 'غير فعال', 'suspended' => 'معلّق'][$user->status]) }}</dd>
                    <dt>{{ __('الموقع') }}</dt>
                    <dd>{{ $user->location ?: __('غير محدد') }}</dd>
                    @if ($showContact)
                        <dt>{{ __('البريد الإلكتروني') }}</dt>
                        <dd><bdi>{{ $user->email }}</bdi></dd>
                        <dt>{{ __('رقم الهاتف') }}</dt>
                        <dd><bdi>{{ $user->phone ?: __('غير محدد') }}</bdi></dd>
                    @endif
                </dl>
                @if ($showContact)
                    <a class="btn btn-outline" href="{{ route('admin.admin.Users') }}">{{ __('المستخدمون') }}</a>
                @endif
            </div>
        </section>
    </main>
@endsection

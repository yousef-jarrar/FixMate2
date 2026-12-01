@extends('layouts.app')

@section('title', __('تفاصيل الرسالة'))
@section('page_id', 'admin-messages')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush
@section('main_class', 'dashboard-content admin-manage')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة / رسائل التواصل') }}</span>
            <h1>{{ __('الرسالة #') }}{{ $message->id }}</h1>
            <p class="page-intro">{{ $message->subject }}</p>
        </div>
        <a class="admin-action-button btn btn-outline" href="{{ route('admin.messages.index') }}" title="{{ __('رجوع للرسائل') }}">
            <x-admin.action-icon name="previous" />
            <span class="sr-only" data-admin-action-label>{{ __('رجوع للرسائل') }}</span>
        </a>
    </div>

    @include('pages.admin.partials.flash-messages')

    <div class="details-grid">
        <section class="panel">
            <h3>{{ __('نص الرسالة') }}</h3>
            <div class="message-body">{{ $message->message }}</div>
        </section>

        <section class="panel">
            <h3>{{ __('معلومات الرسالة') }}</h3>
            <dl class="details-list">
                <dt>{{ __('المرسل') }}</dt>
                <dd>{{ trim($message->sender?->first_name . ' ' . $message->sender?->last_name) ?: '—' }}</dd>
                <dt>{{ __('نوع الحساب') }}</dt>
                <dd>{{ __($senderRole ?? '—') }}</dd>
                <dt>{{ __('الإيميل') }}</dt>
                <dd>
                    @if ($message->sender?->email)
                        <a href="mailto:{{ $message->sender->email }}">{{ $message->sender->email }}</a>
                    @else
                        —
                    @endif
                </dd>
                <dt>{{ __('الهاتف') }}</dt>
                <dd>{{ $message->sender?->phone ?? '—' }}</dd>
                <dt>{{ __('تاريخ الإرسال') }}</dt>
                <dd>{{ $message->created_at?->format('Y-m-d H:i') ?? '—' }}</dd>
                <dt>{{ __('الحالة') }}</dt>
                <dd><span class="pill {{ $message->status === 'pending' ? 'yellow' : 'green' }}">{{ __($statusLabel) }}</span></dd>
                @if ($message->reviewed_at)
                    <dt>{{ __('تاريخ المراجعة') }}</dt>
                    <dd>{{ \Illuminate\Support\Carbon::parse($message->reviewed_at)->format('Y-m-d H:i') }}</dd>
                @endif
            </dl>
        </section>
    </div>

    @if ($message->status === 'pending')
        <div class="panel">
            <div class="panel-head">
                <div>
                    <h3>{{ __('مراجعة الرسالة') }}</h3>
                    <p class="page-intro">{{ __('بعد التواصل مع المرسل عبر الإيميل أو الهاتف، علّم الرسالة كمراجَعة.') }}</p>
                </div>
                <form method="POST" action="{{ route('admin.messages.update', $message) }}">
                    @csrf
                    @method('PATCH')
                    <button type="submit" class="admin-action-button btn btn-yellow" title="{{ __('تعليم كمراجَعة') }}">
                        <x-admin.action-icon name="check" />
                        <span class="sr-only" data-admin-action-label>{{ __('تعليم كمراجَعة') }}</span>
                    </button>
                </form>
            </div>
        </div>
    @endif
@endsection

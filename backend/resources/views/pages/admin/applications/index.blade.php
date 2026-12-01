@extends('layouts.app')

@section('title', __('طلبات انضمام الفنيين'))
@section('page_id', 'admin-applications')
@section('main_class', 'applications-page')

@section('content')
    <header class="admin-page-heading">
        <div>
            <h1>{{ __('طلبات انضمام الفنيين') }}</h1>
            <p>{{ __('راجع بيانات الفنيين وتصاريح العمل قبل الموافقة أو الرفض.') }}</p>
        </div>
    </header>

    @include('pages.admin.partials.flash-messages')

    @if (isset($errors) && $errors->any())
        <div class="admin-alert admin-alert-error" role="alert">{{ $errors->first() }}</div>
    @endif

    <form class="panel applications-toolbar" method="GET" action="{{ route('admin.admin-applications') }}"
        role="search" aria-label="{{ __('تصفية طلبات الانضمام') }}">
        <div class="field">
            <label for="applications-search">{{ __('بحث') }}</label>
            <input id="applications-search" name="search" type="search" maxlength="100"
                value="{{ $filters['search'] ?? '' }}" placeholder="{{ __('الاسم أو البريد أو النبذة') }}">
        </div>
        <div class="field">
            <label for="applications-status">{{ __('حالة الطلب') }}</label>
            <select id="applications-status" name="status">
                <option value="">{{ __('كل الحالات') }}</option>
                @foreach (['pending' => 'قيد المراجعة', 'approved' => 'مقبولة', 'rejected' => 'مرفوضة', 'reviewed' => 'تمت مراجعتها'] as $value => $label)
                    <option value="{{ $value }}" @selected(($filters['status'] ?? null) === $value)>{{ __($label) }}</option>
                @endforeach
            </select>
        </div>
        <div class="field">
            <label for="applications-work-type">{{ __('المهنة') }}</label>
            <select id="applications-work-type" name="work_type">
                <option value="">{{ __('كل المهن') }}</option>
                @foreach ($workTypes as $workType)
                    <option value="{{ $workType }}" @selected(($filters['work_type'] ?? null) === $workType)>{{ __($workType) }}</option>
                @endforeach
            </select>
        </div>
        <div class="applications-toolbar-actions">
            <button class="btn btn-primary" type="submit">
                <x-admin.action-icon name="search" /> {{ __('تصفية') }}
            </button>
            <x-admin.route-link name="admin.admin-applications" label="مسح الفلاتر" icon="reset" class="btn btn-outline" />
        </div>
    </form>

    <section class="panel applications-queue" aria-labelledby="applications-queue-heading">
        <div class="applications-queue-heading">
            <h2 id="applications-queue-heading">{{ __('الطلبات') }}</h2>
            <span class="applications-count">
                <span class="sr-only">{{ __('عدد الطلبات:') }}</span>
                <bdi>{{ $applications->total() }}</bdi>
            </span>
        </div>

        @forelse ($applications as $application)
            @php
                $status = $application->application_status;
                $statusLabel = ['pending' => 'قيد المراجعة', 'approved' => 'مقبول', 'rejected' => 'مرفوض'][$status] ?? $status;
                $name = trim($application->user->first_name.' '.$application->user->last_name);
                $dialogId = 'application-review-'.$application->id;
            @endphp

            <article class="applications-row">
                <div class="applications-person">
                    <span class="admin-tile-icon applications-avatar" aria-hidden="true">
                        <bdi>{{ mb_substr($name, 0, 1) }}</bdi>
                    </span>
                    <div>
                        <h3 dir="auto">{{ $name }}</h3>
                        <p>{{ __($application->work_type) }}</p>
                    </div>
                </div>
                <div class="applications-date">
                    <span>{{ __('تاريخ التقديم') }}</span>
                    @if ($application->applied_at)
                        <time datetime="{{ $application->applied_at->toDateString() }}"><bdi>{{ $application->applied_at->toDateString() }}</bdi></time>
                    @else
                        <span>—</span>
                    @endif
                </div>
                <span @class(['applications-status', 'is-pending' => $status === 'pending', 'is-approved' => $status === 'approved', 'is-rejected' => $status === 'rejected'])>
                    {{ __($statusLabel) }}
                </span>
                <button type="button" @class(['btn', 'btn-primary' => $status === 'pending', 'btn-outline' => $status !== 'pending'])
                    data-open-dialog="{{ $dialogId }}" aria-haspopup="dialog" aria-controls="{{ $dialogId }}">
                    <x-admin.action-icon name="view" />
                    {{ $status === 'pending' ? __('مراجعة الطلب') : __('عرض التفاصيل') }}
                </button>
            </article>

            @include('pages.admin.applications.review-dialog')
        @empty
            <div class="applications-empty">
                <span class="admin-tile-icon"><x-admin.action-icon name="search" /></span>
                <p>{{ __(collect($filters)->contains(fn ($value) => filled($value)) ? 'لا توجد طلبات مطابقة للفلاتر.' : 'لا توجد طلبات انضمام حاليًا.') }}</p>
            </div>
        @endforelse

        {{ $applications->onEachSide(1)->links('components.shared.pager') }}
    </section>
@endsection

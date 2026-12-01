@extends('layouts.app')

@section('title', __('رسائل التواصل'))
@section('page_id', 'admin-messages')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush
@section('main_class', 'dashboard-content admin-manage')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('رسائل التواصل') }}</h1>
            <p class="page-intro">{{ __('رسائل العملاء والمزوّدين الواردة لإدارة المنصة. الرد يتم خارج المنصة.') }}</p>
        </div>
    </div>

    @include('pages.admin.partials.flash-messages')

    <div class="stats">
        <div class="stat">
            <strong>{{ $totalCount }}</strong>
            <span>{{ __('إجمالي الرسائل') }}</span>
        </div>
        <div class="stat">
            <strong>{{ $pendingCount }}</strong>
            <span>{{ __('بانتظار المراجعة') }}</span>
        </div>
        <div class="stat">
            <strong>{{ $reviewedCount }}</strong>
            <span>{{ __('تمت مراجعتها') }}</span>
        </div>
    </div>

    <form method="GET" action="{{ route('admin.messages.index') }}" class="panel hub-filters">
        <div class="field">
            <label for="message-search">{{ __('بحث') }}</label>
            <input id="message-search" name="q" value="{{ $filters['q'] ?? '' }}" maxlength="100" placeholder="{{ __('الموضوع، اسم المرسل أو إيميله') }}">
        </div>
        <div class="field">
            <label for="message-status">{{ __('الحالة') }}</label>
            <select id="message-status" name="status">
                <option value="">{{ __('جميع الحالات') }}</option>
                @foreach ($statuses as $key => $label)
                    <option value="{{ $key }}" @selected(($filters['status'] ?? '') === $key)>{{ __($label) }}</option>
                @endforeach
            </select>
        </div>
        <div class="filter-actions">
            <button class="admin-action-button btn btn-yellow" type="submit" title="{{ __('تصفية') }}">
                <x-admin.action-icon name="search" />
                <span class="sr-only" data-admin-action-label>{{ __('تصفية') }}</span>
            </button>
            <a class="admin-action-button btn btn-outline" href="{{ route('admin.messages.index') }}" title="{{ __('مسح') }}">
                <x-admin.action-icon name="reset" />
                <span class="sr-only" data-admin-action-label>{{ __('مسح') }}</span>
            </a>
        </div>
    </form>

    <div class="panel">
        <div class="panel-head">
            <h3>{{ __('قائمة الرسائل') }}</h3>
            <span class="results-count">{{ trans_choice('عدد الرسائل: :count', $messages->total()) }}</span>
        </div>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>{{ __('الرقم') }}</th>
                        <th>{{ __('الموضوع') }}</th>
                        <th>{{ __('المرسل') }}</th>
                        <th>{{ __('تاريخ الإرسال') }}</th>
                        <th>{{ __('الحالة') }}</th>
                        <th>{{ __('الإجراء') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($messages as $message)
                        <tr>
                            <td>#{{ $message->id }}</td>
                            <td>
                                <span class="cell-title">{{ $message->subject }}</span>
                                <span class="cell-sub">{{ \Illuminate\Support\Str::limit($message->message, 70) }}</span>
                            </td>
                            <td>
                                <span class="cell-title">{{ trim($message->sender?->first_name . ' ' . $message->sender?->last_name) ?: '—' }}</span>
                                <span class="cell-sub">{{ __($roles[$message->sender?->role] ?? '') }}</span>
                            </td>
                            <td class="nowrap">{{ $message->created_at?->format('Y-m-d H:i') ?? '—' }}</td>
                            <td>
                                <span class="pill {{ $message->status === 'pending' ? 'yellow' : 'green' }}">{{ __($statuses[$message->status] ?? $message->status) }}</span>
                            </td>
                            <td>
                                <a class="admin-action-button btn btn-outline btn-sm" href="{{ route('admin.messages.show', $message) }}" title="{{ __('عرض') }}">
                                    <x-admin.action-icon name="view" />
                                    <span class="sr-only" data-admin-action-label>{{ __('عرض') }}</span>
                                </a>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6">
                                <div class="empty-state">
                                    <strong>{{ __('لا توجد رسائل مطابقة') }}</strong>
                                    {{ __('جرّب تغيير البحث أو الفلتر، أو اضغط "مسح".') }}
                                </div>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    {{ $messages->onEachSide(1)->links('components.shared.pager') }}
@endsection

@extends('layouts.app')

@section('title', __('الحجوزات'))
@section('page_id', 'admin-bookings')
@section('main_class', 'dashboard-content admin-manage')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ $showArchived ? 'الحجوزات المؤرشفة' : __('الحجوزات') }}</h1>
            <p class="page-intro">
                @if ($showArchived)
                    {{ __('حجوزات تمت أرشفتها، وتبقى بيانات الدفع المرتبطة بها محفوظة.') }}
                @else
                    {{ $showFullHistory ? __('متابعة سجل الحجوزات الكامل.') : __('عرض أحدث 30 حجزًا، موزّعة على صفحتين كحد أقصى.') }}
                @endif
            </p>
        </div>
        @if ($showArchived)
            <a class="admin-action-button btn btn-outline" href="{{ route('admin.bookings.index') }}" title="{{ __('الحجوزات الحالية') }} ({{ $activeCount }})">
                <x-admin.action-icon name="calendar" />
                <span class="sr-only" data-admin-action-label>{{ __('الحجوزات الحالية') }} ({{ $activeCount }})</span>
                <span class="admin-action-count" aria-hidden="true">{{ $activeCount }}</span>
            </a>
        @else
            <a class="admin-action-button btn btn-outline" href="{{ route('admin.bookings.index', ['archived' => 1]) }}" title="{{ __('عرض الأرشيف') }} ({{ $archivedCount }})">
                <x-admin.action-icon name="archive" />
                <span class="sr-only" data-admin-action-label>{{ __('عرض الأرشيف') }} ({{ $archivedCount }})</span>
                <span class="admin-action-count" aria-hidden="true">{{ $archivedCount }}</span>
            </a>
        @endif
    </div>

    @include('pages.admin.partials.flash-messages')

    @unless ($showArchived)
        <section class="panel fm-deposit-settings" aria-labelledby="deposit-settings-title">
            <div>
                <h2 id="deposit-settings-title">{{ __('عربون الحجوزات') }}</h2>
                <p class="muted" id="deposit-settings-help">{{ __('تُطبّق النسبة على الحجوزات الجديدة بعد حفظها.') }}</p>
            </div>
            <form method="POST" action="{{ route('admin.booking-settings.deposit') }}">
                @csrf
                <div class="field">
                    <label for="deposit-percentage">{{ __('نسبة العربون (%)') }}</label>
                    <input id="deposit-percentage" type="number" name="deposit_percentage" min="1" max="100" required value="{{ old('deposit_percentage', $depositPercentage) }}" aria-describedby="deposit-settings-help">
                    @error('deposit_percentage') <p role="alert">{{ $message }}</p> @enderror
                </div>
                <button class="admin-action-button btn btn-yellow" type="submit" title="{{ __('حفظ النسبة') }}">
                    <x-admin.action-icon name="save" />
                    <span class="sr-only" data-admin-action-label>{{ __('حفظ النسبة') }}</span>
                </button>
            </form>
        </section>
    @endunless

    @include('components.booking.booking-filters', [
        'action' => route('admin.bookings.index', $showArchived ? ['archived' => 1] : ($showFullHistory ? ['full' => 1] : [])),
        'placeholder' => 'رقم الحجز، الخدمة، العميل أو المزوّد',
        'labels' => $statuses,
        'statusLabel' => 'حالة الحجز',
    ])

    <div class="panel">
        <div class="panel-head">
            <h3>{{ $showArchived ? __('قائمة الأرشيف') : __('قائمة الحجوزات') }}</h3>
            <span class="results-count">{{ trans_choice('عدد الحجوزات: :count', $bookings->total()) }}</span>
            @unless ($showArchived)
                @php($historyLabel = $showFullHistory ? 'عرض أحدث الحجوزات' : 'عرض سجل الحجوزات كاملًا')
                <a class="admin-action-button btn btn-outline" title="{{ __($historyLabel) }}"
                    href="{{ route('admin.bookings.index', request()->only(['q', 'status', 'from', 'to']) + ($showFullHistory ? [] : ['full' => 1])) }}">
                    <x-admin.action-icon :name="$showFullHistory ? 'previous' : 'file'" />
                    <span class="sr-only">{{ __($historyLabel) }}</span>
                </a>
            @endunless
        </div>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>{{ __('الرقم') }}</th>
                        <th>{{ __('الخدمة') }}</th>
                        <th>{{ __('العميل') }}</th>
                        <th>{{ __('المزوّد') }}</th>
                        <th>{{ __('الموعد') }}</th>
                        <th>{{ __('السعر') }}</th>
                        <th>{{ __('الحالة') }} <x-shared.info-tip text="حالة تنفيذ الحجز تظهر هنا. افتح التفاصيل لمراجعة الدفع والتأكيدات والاعتراض." /></th>
                        <th>{{ __('الإجراء') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($bookings as $booking)
                        <tr>
                            <td>#{{ $booking->id }}</td>
                            <td><span class="cell-title">{{ __($booking->service_name) }}</span></td>
                            <td>{{ trim($booking->customer?->first_name . ' ' . $booking->customer?->last_name) ?: '—' }}</td>
                            <td>{{ trim($booking->vendorService?->vendor?->first_name . ' ' . $booking->vendorService?->vendor?->last_name) ?: '—' }}</td>
                            <td class="nowrap">
                                <span class="cell-title">{{ $booking->booking_date->format('Y-m-d') }}</span>
                                <span class="cell-sub"><bdi dir="ltr">{{ substr($booking->start_time, 0, 5) }} – {{ substr($booking->end_time, 0, 5) }}</bdi></span>
                            </td>
                            <td class="nowrap">{{ number_format($booking->original_price, 2) }} {{ __('د.أ') }}</td>
                            <td>
                                <span class="pill {{ $statusColors[$booking->status] ?? '' }}">{{ __($statuses[$booking->status] ?? $booking->status) }}</span>
                                @if ($booking->status === 'objection_pending')
                                    <x-shared.info-tip text="العميل أبلغ عن مشكلة في إتمام الخدمة. التسوية بانتظار قرار الإدارة." />
                                @endif
                            </td>
                            <td>
                                <a class="admin-action-button btn btn-outline btn-sm" href="{{ route('admin.bookings.show', $booking) }}" title="{{ __('التفاصيل') }}">
                                    <x-admin.action-icon name="view" />
                                    <span class="sr-only" data-admin-action-label>{{ __('التفاصيل') }}</span>
                                </a>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="8">
                                <div class="empty-state">
                                    <strong>{{ __('لا توجد حجوزات مطابقة') }}</strong>
                                    {{ __('جرّب تغيير البحث أو الفلاتر، أو اضغط "مسح".') }}
                                </div>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    {{ $bookings->onEachSide(1)->links('components.shared.pager') }}
@endsection

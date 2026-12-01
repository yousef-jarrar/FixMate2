@extends('layouts.app')

@section('title', __('تفاصيل الدفعة'))
@section('page_id', 'admin-payments')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush
@section('main_class', 'dashboard-content admin-manage')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة / المدفوعات') }}</span>
            <h1>{{ __('الدفعة #') }}{{ $payment->id }}</h1>
            <p class="page-intro">{{ __($booking?->service_name ?? '') }}</p>
        </div>
        <a class="admin-action-button btn btn-outline" href="{{ route('admin.payments.index') }}" title="{{ __('رجوع للمدفوعات') }}">
            <x-admin.action-icon name="previous" />
            <span class="sr-only" data-admin-action-label>{{ __('رجوع للمدفوعات') }}</span>
        </a>
    </div>

    <div class="details-grid">
        <section class="panel">
            <h3>{{ __('بيانات الدفعة') }}</h3>
            <dl class="details-list">
                <dt>{{ __('الحالة') }}</dt>
                <dd><span class="pill {{ $statusColor }}">{{ __($statusLabel) }}</span></dd>
                <dt>{{ __('المبلغ المدفوع') }}</dt>
                <dd>{{ number_format($payment->amount, 2) }} {{ __('د.أ') }}</dd>
                <dt>{{ __('طريقة الدفع') }}</dt>
                <dd>{{ __($methodLabel) }}</dd>
                <dt>{{ __('تاريخ الدفع') }}</dt>
                <dd>{{ $payment->paid_at?->format('Y-m-d H:i') ?? '—' }}</dd>
                @if ($payment->balance_paid_at)
                    <dt>{{ __('دفعة المتبقي') }}</dt>
                    <dd>{{ number_format((float) $payment->balance_paid_amount, 2) }} {{ __('د.أ') }} · <bdi>{{ $payment->balance_paid_at->format('Y-m-d H:i') }}</bdi></dd>
                @endif
                @if ($booking)
                    <dt>{{ __('سعر الحجز الكامل') }}</dt>
                    <dd>{{ number_format($booking->original_price, 2) }} {{ __('د.أ') }}</dd>
                    <dt>{{ __('المتبقي عند الوصول') }}</dt>
                    <dd>{{ number_format($remainingAmount, 2) }} {{ __('د.أ') }}</dd>
                @endif
            </dl>
        </section>

        <section class="panel">
            <h3>{{ __('الحجز المرتبط') }}</h3>
            @if ($booking)
                <dl class="details-list">
                    <dt>{{ __('رقم الحجز') }}</dt>
                    <dd>
                        <a href="{{ route('admin.bookings.show', $booking) }}">#{{ $booking->id }}</a>
                        @if ($booking->trashed())
                            <span class="pill">{{ __('مؤرشف') }}</span>
                        @endif
                    </dd>
                    <dt>{{ __('موعد الخدمة') }}</dt>
                    <dd>{{ $booking->booking_date->format('Y-m-d') }} · {{ substr($booking->start_time, 0, 5) }}</dd>
                    <dt>{{ __('العميل') }}</dt>
                    <dd>{{ trim($booking->customer?->first_name . ' ' . $booking->customer?->last_name) ?: '—' }}</dd>
                    <dt>{{ __('المزوّد') }}</dt>
                    <dd>{{ trim($booking->vendorService?->vendor?->first_name . ' ' . $booking->vendorService?->vendor?->last_name) ?: '—' }}</dd>
                    <dt>{{ __('طلب استرداد') }}</dt>
                    <dd>{{ $booking->refundRequest ? __('يوجد طلب استرداد') : __('لا يوجد') }}</dd>
                </dl>
            @else
                <p class="page-intro">{{ __('الحجز المرتبط غير موجود.') }}</p>
            @endif
        </section>
    </div>

    <div class="panel">
        <div class="panel-head">
            <h3>{{ __('حركات محفظة المزوّد لهذا الحجز') }}</h3>
            <span class="results-count">{{ trans_choice('عدد الحركات: :count', $booking?->walletTransactions->count() ?? 0) }}</span>
        </div>
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>{{ __('الرقم') }}</th>
                        <th>{{ __('النوع') }}</th>
                        <th>{{ __('المبلغ') }}</th>
                        <th>{{ __('الوصف') }}</th>
                        <th>{{ __('التاريخ') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($booking?->walletTransactions ?? [] as $transaction)
                        <tr>
                            <td>#{{ $transaction->id }}</td>
                            <td>{{ __($transactionTypes[$transaction->transaction_type] ?? $transaction->transaction_type) }}</td>
                            <td>{{ number_format($transaction->amount, 2) }} {{ __('د.أ') }}</td>
                            <td>{{ __($transaction->description ?? '—') }}</td>
                            <td>{{ $transaction->created_at?->format('Y-m-d H:i') ?? '—' }}</td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="5">
                                <div class="empty-state">
                                    <strong>{{ __('لا توجد حركات بعد') }}</strong>
                                    {{ __('يُضاف المبلغ لمحفظة المزوّد بعد اكتمال الخدمة وانتهاء مهلة الاعتراض.') }}
                                </div>
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection

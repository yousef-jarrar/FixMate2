@extends('layouts.app')

@section('title', __('تفاصيل الحجز'))
@section('page_id', 'admin-booking-details')
@section('main_class', 'dashboard-content admin-manage booking-inspect')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush

@section('content')
    @php
        $payment = $booking->payment;
        $refund = $booking->refundRequest;
        $events = [
            'إنشاء الحجز' => $booking->created_at,
            'موافقة الفني' => $booking->approved_at,
            'تأكيد العميل للاكتمال' => $booking->customer_completed_at,
            'تأكيد الفني للاكتمال' => $booking->vendor_completed_at,
            'اكتمال الحجز' => $booking->completed_at,
            'إلغاء الحجز' => $booking->cancelled_at,
        ];
    @endphp
    <div class="booking-inspect-header">
        <div>
            <span class="muted">{{ __('الحجز') }} <bdi>#{{ $booking->id }}</bdi></span>
            <h1>{{ __($booking->service_name) }}</h1>
        </div>
        <a class="admin-action-button btn btn-outline" href="{{ route('admin.bookings.index', $booking->trashed() ? ['archived' => 1] : []) }}" title="{{ __('رجوع للحجوزات') }}">
            <x-admin.action-icon name="previous" />
            <span class="sr-only" data-admin-action-label>{{ __('رجوع للحجوزات') }}</span>
        </a>
    </div>

    @if ($booking->trashed())
        <div class="admin-alert admin-alert-error" role="status">
            <div>
                <strong>{{ __('حجز مؤرشف') }}</strong>
                <x-booking.dialog-date-time :value="$booking->deleted_at" />
            </div>
        </div>
    @endif

    <dl class="booking-inspect-summary">
        <div>
            <dt>{{ __('حالة الحجز') }} <x-shared.info-tip text="حالة تنفيذ الزيارة مستقلة عن الدفع والاسترداد. راجع القسم المالي ومواعيد تأكيد الطرفين أدناه." /></dt>
            <dd><span class="pill {{ $statusColor }}">{{ __($statusLabel) }}</span></dd>
        </div>
        <div>
            <dt>{{ __('موعد الخدمة') }}</dt>
            <dd>
                <bdi>{{ $booking->booking_date?->format('d/m/Y') ?? '—' }}</bdi>
                <small><bdi>{{ substr($booking->start_time, 0, 5) }} – {{ substr($booking->end_time, 0, 5) }}</bdi></small>
            </dd>
        </div>
        <div>
            <dt>{{ __('قيمة الحجز') }}</dt>
            <dd><bdi>{{ number_format($booking->original_price, 2) }}</bdi> {{ __('د.أ') }}</dd>
        </div>
    </dl>

    @if (filled($booking->service_description))
        <section class="panel booking-inspect-section">
            <h2>{{ __('وصف الخدمة') }}</h2>
            <p class="booking-inspect-description">{{ __($booking->service_description) }}</p>
        </section>
    @endif

    <div class="booking-inspect-grid">
        <section class="panel booking-inspect-section">
            <h2>{{ __('أطراف الحجز') }}</h2>
            <dl class="booking-inspect-fields">
                @foreach (['العميل' => $booking->customer, 'مقدّم الخدمة' => $booking->vendorService?->vendor] as $role => $participant)
                    <div>
                        <dt>{{ __($role) }}</dt>
                        <dd>
                            <strong>{{ trim($participant?->first_name . ' ' . $participant?->last_name) ?: '—' }}</strong>
                            <small><bdi>{{ $participant?->email ?? '—' }}</bdi></small>
                        </dd>
                    </div>
                @endforeach
            </dl>
        </section>

        <section class="panel booking-inspect-section">
            <h2>{{ __('الدفع والاسترداد') }}</h2>
            <dl class="booking-inspect-fields">
                <div>
                    <dt>{{ __('حالة الدفع') }}</dt>
                    <dd>{{ __($payment ? $paymentStatusLabel : 'لا توجد دفعة مسجّلة.') }}</dd>
                </div>
                @if ($payment)
                    <div><dt>{{ __('رقم الدفعة') }}</dt><dd><bdi>#{{ $payment->id }}</bdi></dd></div>
                    <div><dt>{{ __('المبلغ المسجّل') }}</dt><dd><bdi>{{ number_format($payment->amount, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                    @if ($payment->paid_at)
                        <div><dt>{{ __('تاريخ الدفع') }}</dt><dd><x-booking.dialog-date-time :value="$payment->paid_at" /></dd></div>
                    @endif
                @endif
                <div><dt>{{ __('طلب الاسترداد') }}</dt><dd>{{ __($refund ? $refundStatusLabel : 'لا يوجد.') }}</dd></div>
                @if ($refund)
                    <div><dt>{{ __('اعتراض العميل') }}</dt><dd>{{ $refund->reason }}@if (Route::has('admin.refunds.index')) · <a href="{{ route('admin.refunds.index', ['search' => $booking->id]) }}">{{ __('فتح المراجعة') }}</a>@endif</dd></div>
                @endif
                @if ($refund?->refund_amount !== null)
                    <div><dt>{{ __('مبلغ الاسترداد') }}</dt><dd><bdi>{{ number_format($refund->refund_amount, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                @endif
                @if ($booking->objection_deadline)
                    <div><dt>{{ __('نهاية مهلة الاعتراض') }}</dt><dd><x-booking.dialog-date-time :value="$booking->objection_deadline" /></dd></div>
                @endif
                @if ($booking->cancellation_refund_amount !== null)
                    <div><dt>{{ __('استرداد الإلغاء للعميل') }}</dt><dd><bdi>{{ number_format($booking->cancellation_refund_amount, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                    <div><dt>{{ __('حصة المنصة من الإلغاء') }}</dt><dd><bdi>{{ number_format($booking->cancellation_platform_share, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                    <div><dt>{{ __('تسوية محفظة الفني') }}</dt><dd><bdi>{{ number_format($booking->cancellation_vendor_amount ?? 0, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                @endif
            </dl>
        </section>

        <section class="panel booking-inspect-section booking-inspect-timeline">
            <h2>{{ __('سجل الحجز') }}</h2>
            <dl class="booking-inspect-fields">
                @foreach (collect($events)->filter()->sortBy(fn ($date) => $date->timestamp) as $label => $time)
                    <div><dt>{{ __($label) }}</dt><dd><x-booking.dialog-date-time :value="$time" /></dd></div>
                @endforeach
                @if ($booking->cancelled_at)
                    @if ($booking->cancelledByUser)
                        <div><dt>{{ __('ألغاه') }}</dt><dd>{{ $booking->cancelledByUser->first_name }} {{ $booking->cancelledByUser->last_name }}</dd></div>
                    @endif
                    <div><dt>{{ __('غرامة الإلغاء') }}</dt><dd><bdi>{{ number_format($booking->cancellation_penalty, 2) }}</bdi> {{ __('د.أ') }}</dd></div>
                @endif
            </dl>
        </section>
    </div>

    @unless ($booking->trashed())
        <div class="panel">
            <div class="panel-head">
                <div>
                    <h3>{{ __('أرشفة الحجز') }}</h3>
                    <p class="page-intro">{{ __('يختفي الحجز من القائمة الحالية وينتقل إلى الأرشيف، ولا تُحذف بيانات الدفع.') }}</p>
                </div>
                <x-shared.archive-button :action="route('admin.bookings.destroy', $booking)"
                    :message="__('هل تريد حذف الحجز #:id؟ سيبقى الحجز في الأرشيف وتُحفظ بيانات الدفع المرتبطة به.', ['id' => $booking->id])"
                    label="حذف الحجز" />
            </div>
        </div>
    @endunless
@endsection

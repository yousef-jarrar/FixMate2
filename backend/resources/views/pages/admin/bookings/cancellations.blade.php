@extends('layouts.app')
@section('title', __('الإلغاءات'))
@section('page_id', 'admin-cancellations')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('الإلغاءات') }}</h1>
        </div>
    </div>

    @if(session('success'))
        <div class="alert alert-success" style="background: #e6f9e6; color: #1e7e34; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #c3e6cb;">
            {{ session('success') }}
        </div>
    @endif

    <div class="panel" style="background: var(--surface); border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 6px;">{{ __('سجل الحجوزات الملغاة') }}</h3>
        <p class="muted" style="margin-top: 0; margin-bottom: 20px;">{{ __('يمكن إلغاء الحجز المدفوع خلال أول ساعتين من الدفع. عند الإلغاء، غرامة العميل 30٪ إذا ألغى العميل، وغرامة الفني 15٪ إذا ألغى الفني.') }}</p>

        <div class="table-wrap">
            <table style="width: 100%; border-collapse: collapse; text-align: right;">
                <thead>
                    <tr style="border-bottom: 1px solid var(--line); color: var(--muted); font-size: 0.9rem;">
                        <th >{{ __('الرقم') }}</th>
                        <th >{{ __('الخدمة') }}</th>
                        <th >{{ __('العميل') }}</th>
                        <th >{{ __('تاريخ الحجز') }}</th>
                        <th >{{ __('الملغي') }}</th>
                        <th >{{ __('تاريخ الإلغاء') }}</th>
                        <th >{{ __('الغرامة') }}</th>
                        <th >{{ __('الإجراء') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($cancellations as $cancellation)
                        <tr style="border-bottom: 1px solid #f8fafc; font-size: 0.92rem;">
                            <td style=" color: var(--muted);">
                                {{ $loop->iteration + ($cancellations->currentPage() - 1) * $cancellations->perPage() }}
                            </td>

                            <td style=" font-weight: bold; color: var(--ink);">
                                {{ __($cancellation->service_name ?? __('خدمة غير محددة')) }}
                                <div style="font-size: 0.8rem; color: var(--muted); font-weight: normal;">
                                    {{ number_format($cancellation->original_price, 2) }} {{ __('د.أ') }}
                                </div>
                            </td>

                            <td style=" color: var(--ink-2);">
                                {{ $cancellation->customer->name ?? trim(($cancellation->customer->first_name ?? '') . ' ' . ($cancellation->customer->last_name ?? '')) ?: __('عميل غير مسجل') }}
                            </td>

                            <td style=" color: var(--muted);">
                                {{ optional($cancellation->booking_date)->format('Y-m-d') ?? '—' }}
                            </td>

                            <td >
        @if($cancellation->cancelled_by == $cancellation->customer_id)
<span style="background: #e0f2fe; color: #0369a1; padding: 3px 10px; border-radius: 6px; font-size: 0.82rem; font-weight: bold;">
    {{ __('العميل') }}
</span>
        @elseif($cancellation->cancelledByUser)
<span style="background: #fef3c7; color: #b45309; padding: 3px 10px; border-radius: 6px; font-size: 0.82rem; font-weight: bold;">
{{ __('الفني') }}
</span>
        @else
<span style="color: #94a3b8;">—</span>
        @endif
    </td>

                            <td style=" color: var(--muted); font-size: 0.85rem;">
                                {{ optional($cancellation->cancelled_at)->format('Y-m-d H:i') ?? '—' }}
                            </td>

                            <td style=" font-weight: bold; color: {{ $cancellation->cancellation_penalty > 0 ? '#dc2626' : '#64748b' }};">
                                <bdi>{{ number_format($cancellation->cancellation_penalty, 2) }}</bdi> {{ __('د.أ') }}
                            </td>

                            <td >
                                <a class="admin-action-button btn btn-outline btn-sm" href="{{ route('admin.bookings.show', $cancellation) }}" title="{{ __('عرض الحجز') }}">
                                    <x-admin.action-icon name="calendar" />
                                    <span class="sr-only" data-admin-action-label>{{ __('عرض الحجز') }}</span>
                                </a>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="9" style="text-align: center; color: #94a3b8;">
                                {{ __('لا توجد أي حجوزات ملغاة حتى الآن.') }}
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        {{ $cancellations->onEachSide(1)->links('components.shared.pager') }}
    </div>
@endsection

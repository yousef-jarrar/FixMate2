@extends('layouts.app')
@section('title', __('حركات المحفظة'))
@section('page_id', 'admin-wallet')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('حركات المحفظة') }}</h1>
        </div>
    </div>
    <div class="panel">
        @php
            $types = [
                'credit' => 'إضافة رصيد',
                'payout' => 'صرف مستحقات',
                'penalty' => 'خصم',
                'refund_share' => 'حصة الاسترداد',
                'adjustment' => 'تسوية',
            ];
        @endphp
        <div class="table-wrap">
            <table style="width: 100%; border-collapse: collapse; text-align: right;">
                <thead>
                    <tr>
                        <th>{{ __('الرقم') }}</th>
                        <th>{{ __('الفني') }}</th>
                        <th>{{ __('الحجز') }}</th>
                        <th>{{ __('نوع الحركة') }}</th>
                        <th>{{ __('المبلغ') }}</th>
                        <th>{{ __('الوصف') }}</th>
                        <th>{{ __('التاريخ') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($transactions as $transaction)
                        <tr>
                            <td>{{ $transaction->id }}</td>
                            <td>
                                @if ($transaction->vendor)
                                    {{ $transaction->vendor->first_name }} {{ $transaction->vendor->last_name }}
                                @else
                                    —
                                @endif
                            </td>
                            <td>
                                @if ($transaction->booking)
                                    <a href="{{ route('admin.bookings.show', $transaction->booking) }}">
                                        #{{ $transaction->booking->id }} · {{ __($transaction->booking->service_name) }}
                                    </a>
                                @else
                                    —
                                @endif
                            </td>
                            <td>{{ __($types[$transaction->transaction_type] ?? $transaction->transaction_type) }}</td>
                            <td>{{ number_format($transaction->amount, 2) }} {{ __('د.أ') }}</td>
                            <td>{{ __($transaction->description ?: '—') }}</td>
                            <td>{{ $transaction->created_at?->format('Y-m-d H:i') ?? '—' }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="7">{{ __('لا توجد حركات محفظة.') }}</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        {{ $transactions->onEachSide(1)->links('components.shared.pager') }}
    </div>
@endsection

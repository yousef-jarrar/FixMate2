<div class="panel">
    <div class="section-head">
        <div>
            <h2>{{ __('قائمة طلبات الاسترداد') }}</h2>
            <p class="muted">
                {{ __('اختر عرض التفاصيل لمراجعة الاعتراض واتخاذ القرار.') }}
            </p>
        </div>
    </div>

    @if ($refunds->isNotEmpty())
        <p class="refunds-scroll-hint" id="refunds-scroll-hint">{{ __('↔ اسحب الجدول يمين أو شمال لعرض باقي التفاصيل.') }}</p>
    @endif
    <div class="table-wrap refunds-table-scroll" @if ($refunds->isNotEmpty()) tabindex="0" role="region" aria-label="{{ __('جدول طلبات الاسترداد') }}" aria-describedby="refunds-scroll-hint" @endif>
        <table>
            <thead>
                <tr>
                    <th scope="col" class="refunds-customer-column">{{ __('العميل') }}</th>
                    <th>{{ __('رقم الطلب') }}</th>
                    <th>{{ __('الخدمة') }}</th>
                    <th>{{ __('مقدم الخدمة') }}</th>
                    <th>{{ __('مبلغ الحجز') }}</th>
                    <th>{{ __('تاريخ الطلب') }}</th>
                    <th>{{ __('الحالة') }}</th>
                    <th>{{ __('الإجراء') }}</th>
                </tr>
            </thead>

            <tbody>
                @forelse ($refunds as $refund)
                    @php
                        $booking = $refund->booking;
                        $customer = $refund->customer;
                        $vendor = $booking?->vendorService?->vendor;

                        $status = $refund->status;

                        $statusClass = match ($status) {
                            'pending' => 'yellow',
                            'accepted' => 'green',
                            'rejected' => 'red',
                            default => 'yellow',
                        };

                        $amount = (float) ($booking?->original_price ?? 0);
                    @endphp

                    <tr>
                        <td class="refunds-customer-column">
                            {{ $customer?->first_name ?? '' }}
                            {{ $customer?->last_name ?? '' }}
                        </td>
                        <td>{{ $refunds->firstItem() + $loop->index }}</td>
                        <td>
                            {{ __($booking?->service_name ?? $booking?->vendorService?->service?->name ?? '—') }}
                        </td>

                        <td>
                            {{ $vendor?->first_name ?? '' }}
                            {{ $vendor?->last_name ?? '' }}
                        </td>

                        <td>
                            <strong class="price">
                                {{ number_format($amount, 2) }} {{ __('د.أ') }}
                            </strong>
                        </td>

                        <td>
                            {{ $refund->created_at?->format('Y/m/d') ?? '—' }}
                        </td>

                        <td>
                            <span class="pill {{ $statusClass }}">
                                {{ __($statusLabels[$status] ?? $status) }}
                            </span>
                        </td>

                        <td>
                            <button
                                type="button"
                                class="admin-action-button btn btn-outline"
                                data-open-dialog="refund-details-{{ $refund->id }}"
                             title="{{ __('عرض التفاصيل') }}">
                                <x-admin.action-icon name="view" />
                                <span class="sr-only" data-admin-action-label>{{ __('عرض التفاصيل') }}</span>
                            </button>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="8">
                            <div class="empty-state">
                                <h3>{{ __('لا توجد طلبات استرداد') }}</h3>
                                <p class="muted">
                                    {{ __('لا توجد طلبات مطابقة للبحث أو الفلترة الحالية.') }}
                                </p>
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    @if ($refunds && method_exists($refunds, 'links'))
        <div class="pagination-wrap">
            {{ $refunds->onEachSide(1)->links('components.shared.pager') }}
        </div>
    @endif
</div>

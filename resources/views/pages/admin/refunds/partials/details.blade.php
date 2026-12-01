@foreach ($refunds ?? [] as $refund)
    @php
        $booking = $refund->booking;
        $customer = $refund->customer;
        $vendor = $booking?->vendorService?->vendor;

        $amount = (float) ($booking?->payment?->amount ?? $booking?->original_price ?? 0);

        $customerRefund = $amount * 0.70;
        $vendorAcceptedShare = $amount * 0.15;
        $platformShare = $amount * 0.15;
        $vendorNormalShare = $amount * 0.85;
    @endphp

    <dialog
        id="refund-details-{{ $refund->id }}"
        class="panel refund-dialog"
        aria-labelledby="refund-title-{{ $refund->id }}"
    >
        <div class="section-head">
            <div>
                <span class="small muted">
                    {{ __('تفاصيل طلب الاسترداد') }}
                </span>

                <h2 id="refund-title-{{ $refund->id }}">
                    {{ __('الطلب #') }}{{ $refund->id }}
                </h2>
            </div>

            <button
                type="button"
                class="admin-action-button btn btn-outline"
                data-close-dialog
             title="{{ __('إغلاق') }}">
                <x-admin.action-icon name="close" />
                <span class="sr-only" data-admin-action-label>{{ __('إغلاق') }}</span>
            </button>
        </div>

        <div class="refund-details-content">


            <section>
                <h3>{{ __('معلومات الحجز') }}</h3>

                <div class="refund-info-grid">
                    <p>
                        <span class="muted">{{ __('رقم الحجز') }}</span>
                        <strong>#{{ $booking?->id ?? '—' }}</strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('الخدمة') }}</span>
                        <strong>
                            {{ __($booking?->service_name ?? $booking?->vendorService?->service?->name ?? '—') }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('العميل') }}</span>
                        <strong>
                            {{ $customer?->first_name }}
                            {{ $customer?->last_name }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('مقدم الخدمة') }}</span>
                        <strong>
                            {{ $vendor?->first_name }}
                            {{ $vendor?->last_name }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('مبلغ الحجز') }}</span>
                        <strong>
                            {{ number_format($amount, 2) }} {{ __('د.أ') }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('تاريخ إكمال الخدمة') }}</span>
                        <strong>
                            {{ $booking?->completed_at?->format('Y/m/d H:i') ?? '—' }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('تاريخ تقديم الاعتراض') }}</span>
                        <strong>
                            {{ $refund->created_at?->format('Y/m/d H:i') ?? '—' }}
                        </strong>
                    </p>

                    <p>
                        <span class="muted">{{ __('حالة الطلب') }}</span>
                        <strong>
                            {{ __($statusLabels[$refund->status] ?? $refund->status) }}
                        </strong>
                    </p>
                </div>
            </section>

            <hr>


            <section>
                <h3>{{ __('سبب الاعتراض') }}</h3>

                <p>
                    {{ $refund->reason ?: __('لم يتم تقديم سبب.') }}
                </p>
            </section>


            <section>
                <h3>{{ __('الإثباتات المرفقة') }}</h3>

                @if (($availableEvidence[$refund->id] ?? false))
                    <a
                        href="{{ route('admin.refunds.evidence', $refund) }}"
                        target="_blank"
                        rel="noopener"
                        class="admin-action-button btn btn-outline"
                     title="{{ __('عرض الإثبات المرفق') }}">
                        <x-admin.action-icon name="file" />
                        <span class="sr-only" data-admin-action-label>{{ __('عرض الإثبات المرفق') }}</span>
                    </a>
                @else
                    <p class="muted">
                        {{ __('لا توجد إثباتات مرفقة بهذا الطلب.') }}
                    </p>
                @endif
            </section>

            <hr>


            <section>
                <h3>{{ __('التوزيع المالي عند اتخاذ القرار') }}</h3>

                @if ($refund->is_no_show)
                    <p>{{ __('هذا بلاغ عدم حضور. عند قبوله يُردّ كامل العربون :amount. عند رفضه يعود الحجز إلى مؤكد.', ['amount' => number_format($amount, 2).' '.__('د.أ')]) }}</p>
                @else
                <div class="refund-financial-grid">
                    <div class="panel">
                        <h4>{{ __('في حال قبول الاعتراض') }}</h4>

                        <p>
                            {{ __('استرداد العميل (70%):') }}
                            <strong>
                                {{ number_format($customerRefund, 2) }} {{ __('د.أ') }}
                            </strong>
                        </p>

                        <p>
                            {{ __('حصة مقدم الخدمة (15%):') }}
                            <strong>
                                {{ number_format($vendorAcceptedShare, 2) }} {{ __('د.أ') }}
                            </strong>
                        </p>

                        <p>
                            {{ __('حصة المنصة (15%):') }}
                            <strong>
                                {{ number_format($platformShare, 2) }} {{ __('د.أ') }}
                            </strong>
                        </p>
                    </div>

                    <div class="panel">
                        <h4>{{ __('في حال رفض الاعتراض') }}</h4>

                        <p>
                            {{ __('حصة مقدم الخدمة (85%):') }}
                            <strong>
                                {{ number_format($vendorNormalShare, 2) }} {{ __('د.أ') }}
                            </strong>
                        </p>

                        <p>
                            {{ __('حصة المنصة (15%):') }}
                            <strong>
                                {{ number_format($platformShare, 2) }} {{ __('د.أ') }}
                            </strong>
                        </p>
                    </div>
                </div>

                <p class="small muted">
                    {{ __('يتم احتساب النسب من المبلغ المدفوع. تبقى مستحقات مقدم الخدمة معلقة حتى اتخاذ القرار بشأن الاعتراض.') }}
                </p>
                @endif
            </section>


            @if ($refund->status === 'pending')
                <div class="moderation-actions">
                    <button
                        type="button"
                        class="admin-action-button btn btn-yellow"
                        data-open-dialog="refund-action-dialog" data-close-previous
                    data-confirm-action="{{ route('admin.refunds.decide', $refund) }}"
                    data-confirm-method="POST" data-confirm-status="accepted" data-confirm-positive="true"
                    data-confirm-title="{{ __('قبول الاعتراض') }}"
                    data-confirm-message="{{ __('هل تريد قبول طلب الاسترداد رقم :id؟', ['id' => $refund->id]) }}"
                    data-confirm-label="{{ __('تأكيد') }}"
                     title="{{ __('قبول الاعتراض') }}">
                        <x-admin.action-icon name="check" />
                        <span class="sr-only" data-admin-action-label>{{ __('قبول الاعتراض') }}</span>
                    </button>

                    <button
                        type="button"
                        class="admin-action-button btn btn-danger"
                        data-open-dialog="refund-action-dialog" data-close-previous
                    data-confirm-action="{{ route('admin.refunds.decide', $refund) }}"
                    data-confirm-method="POST" data-confirm-status="rejected" data-confirm-positive="false"
                    data-confirm-title="{{ __('رفض الاعتراض') }}"
                    data-confirm-message="{{ __('هل تريد رفض طلب الاسترداد رقم :id؟', ['id' => $refund->id]) }}"
                    data-confirm-label="{{ __('تأكيد') }}"
                     title="{{ __('رفض الاعتراض') }}">
                        <x-admin.action-icon name="close" />
                        <span class="sr-only" data-admin-action-label>{{ __('رفض الاعتراض') }}</span>
                    </button>
                </div>
            @else
                <div class="notice">
                    {{ __('تمت مراجعة هذا الاعتراض واتخاذ القرار.') }}
                </div>

                @if ($refund->reviewed_at)
                    <p class="small muted">
                        {{ __('تاريخ القرار:') }}
                        {{ $refund->reviewed_at->format('Y/m/d H:i') }}
                    </p>
                @endif
                @if ($refund->refund_amount !== null)
                    <p class="small muted">{{ __('مبلغ الاسترداد:') }} <bdi>{{ number_format($refund->refund_amount, 2) }}</bdi> {{ __('د.أ') }}</p>
                @endif
            @endif
        </div>
    </dialog>
@endforeach

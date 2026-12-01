<div class="requests-list" style="margin-top: 20px;">

    @forelse ($requests as $offer)

        <article class="panel request-card">

            <div class="request-top">

                <div>
                    <h2>
                        {{ __($offer->service->name ?? __('خدمة غير معروفة')) }}
                    </h2>

                    <p class="muted">
                        {{ $offer->service->category->name ?? __('بدون قسم') }}
                        ·
                        {{ $offer->vendor->first_name ?? '' }}
                        {{ $offer->vendor->last_name ?? '' }}
                    </p>
                </div>

                <span class="request-status
                    {{ match($offer->status) {
                        'pending' => 'status-pending',
                        'active' => 'status-active',
                        'rejected' => 'status-rejected',
                        default => ''
                    } }}
                ">
                    {{ match($offer->status) {
                        'pending' => __('قيد المراجعة'),
                        'active' => __('مقبول'),
                        'inactive' => __('غير فعال'),
                        'rejected' => __('مرفوض'),
                        default => $offer->status
                    } }}
                </span>

            </div>

            <p class="request-description">
                {{ __($offer->description) }}
            </p>
            @if ($offerImage = $imageUrls[$offer->id] ?? null)
                <figure class="offer-image-preview">
                    <img class="offer-image" src="{{ $offerImage }}" alt="{{ __('صورة الخدمة') }}" width="480" height="270" loading="lazy">
                </figure>
            @endif

            <div class="request-details">

                <span>
                    {{ __('السعر:') }}
                    {{ number_format($offer->price, 2) }} {{ __('د.أ') }}
                </span>

                @if ($offer->duration_minutes)
                    <span>
                        {{ __('المدة:') }}
                        {{ $offer->duration_minutes }} {{ __('دقيقة') }}
                    </span>
                @endif

            </div>

            @if ($offer->status === 'pending')

                <div class="request-actions">

                    <button
                        type="button"
                        class="admin-action-button btn request-approve"
                        data-open-dialog="service-suggestion-dialog"
                    data-confirm-action="{{ route('admin.service-requests.decide', $offer) }}"
                    data-confirm-method="POST" data-confirm-status="active" data-confirm-positive="true"
                    data-confirm-title="{{ __('موافقة') }}"
                    data-confirm-message="{{ __('هل تريد قبول طلب إضافة هذه الخدمة؟') }}"
                    data-confirm-label="{{ __('تأكيد') }}" title="{{ __('موافقة') }}">
                        <x-admin.action-icon name="check" />
                        <span class="sr-only" data-admin-action-label>{{ __('موافقة') }}</span>
                    </button>

                    <button
                        type="button"
                        class="admin-action-button btn request-reject"
                        data-open-dialog="service-suggestion-dialog"
                    data-confirm-action="{{ route('admin.service-requests.decide', $offer) }}"
                    data-confirm-method="POST" data-confirm-status="rejected" data-confirm-positive="false"
                    data-confirm-title="{{ __('رفض') }}"
                    data-confirm-message="{{ __('هل تريد رفض طلب إضافة هذه الخدمة؟') }}"
                    data-confirm-label="{{ __('تأكيد') }}" title="{{ __('رفض') }}">
                        <x-admin.action-icon name="close" />
                        <span class="sr-only" data-admin-action-label>{{ __('رفض') }}</span>
                    </button>

                </div>

            @elseif ($offer->rejection_reason)

                <div class="request-reason">
                    <strong>{{ __('سبب الرفض:') }}</strong>
                    {{ $offer->rejection_reason }}
                </div>

            @endif

        </article>

    @empty

        <div class="panel requests-empty">
            <h3>{{ __('لا توجد طلبات') }}</h3>
            <p class="muted">
                {{ __('لا توجد طلبات مطابقة للبحث أو الفلترة.') }}
            </p>
        </div>

    @endforelse

</div>

@forelse ($entries as $entry)
    <article class="admin-feed-item">
        <div class="admin-feed-top">
            @if ($type === 'reviews')
                <strong>{{ $entry->reviewer?->first_name ?? __('مستخدم') }} {{ $entry->reviewer?->last_name }}</strong>
                <span class="admin-rating" aria-label="{{ $entry->rating }} {{ __('من 5') }}">★ {{ $entry->rating }}/5</span>
            @else
                <strong>{{ __('طلب') }} <bdi>#{{ $entry->id }}</bdi></strong>
                <span class="admin-status">{{ ['pending' => __('قيد المراجعة'), 'accepted' => __('مقبول'), 'rejected' => __('مرفوض')][$entry->status] ?? $entry->status }}</span>
            @endif
        </div>
        @if ($type === 'reviews')
            <p dir="auto">{{ $entry->comment ?: __('تقييم بدون تعليق') }}</p>
            <small class="muted">{{ __('للمستخدم') }} {{ $entry->reviewedUser?->first_name ?? '—' }} {{ $entry->reviewedUser?->last_name }} · <bdi>{{ $entry->created_at?->format('Y-m-d') ?? '—' }}</bdi></small>
        @else
            <p dir="auto">{{ $entry->reason }}</p>
            <small class="muted">{{ $entry->customer?->first_name ?? '—' }} {{ $entry->customer?->last_name }} · {{ __('الحجز') }} <bdi>#{{ $entry->booking_id }}</bdi> · <bdi>{{ $entry->created_at?->format('Y-m-d') ?? '—' }}</bdi></small>
        @endif
    </article>
@empty
    <p class="muted">{{ $type === 'reviews' ? __('لا توجد تقييمات بعد.') : __('لا توجد طلبات استرجاع بعد.') }}</p>
@endforelse

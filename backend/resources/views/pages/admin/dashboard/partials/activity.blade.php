<section class="panel admin-section">
    <div class="admin-section-heading">
        <h2>{{ __($title) }}</h2>
        @if ($hasMore)
            <button class="admin-action-button btn btn-outline btn-sm" type="button" data-open-dialog="overview-{{ $type }}"
                aria-haspopup="dialog" aria-controls="overview-{{ $type }}" title="{{ __('عرض الباقي') }}">
                <x-admin.action-icon name="more" />
                <span class="sr-only">{{ __('عرض الباقي') }}</span>
            </button>
        @endif
    </div>

    @include('pages.admin.dashboard.partials.activity-items')

    @if ($hasMore)
        <dialog class="hub-dialog fm-activity-dialog" id="overview-{{ $type }}"
            data-overview-activity="{{ route('api.admin.dashboard.activity', $type) }}"
            data-loading-message="{{ __('جارٍ تحميل السجلات…') }}"
            data-failure-message="{{ __('تعذّر تحميل السجلات. حاول مرة ثانية.') }}"
            aria-labelledby="overview-{{ $type }}-title">
            <header class="dialog-head">
                <h2 id="overview-{{ $type }}-title">{{ __($title) }}</h2>
                <button class="admin-action-button btn btn-outline btn-sm" type="button" data-close-dialog autofocus title="{{ __('إغلاق') }}">
                    <x-admin.action-icon name="close" />
                    <span class="sr-only">{{ __('إغلاق') }}</span>
                </button>
            </header>
            <div class="fm-activity-scroll" data-activity-scroll tabindex="0" role="region" aria-label="{{ __($title) }}">
                <div data-activity-items></div>
                <p class="muted" data-activity-status role="status"></p>
                <button class="admin-action-button btn btn-outline btn-sm" type="button" data-activity-more hidden title="{{ __('تحميل المزيد') }}">
                    <x-admin.action-icon name="more" />
                    <span class="sr-only">{{ __('تحميل المزيد') }}</span>
                </button>
            </div>
        </dialog>
    @endif
</section>

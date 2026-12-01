@php($jordanian = $application->nationality === 'jordanian')

<dialog class="hub-dialog applications-review-dialog" id="{{ $dialogId }}" data-step-dialog aria-labelledby="{{ $dialogId }}-title">
    <header class="dialog-head">
        <h2 id="{{ $dialogId }}-title">{{ __('مراجعة طلب :name', ['name' => $application->user->first_name]) }}</h2>
        <button class="admin-action-button btn btn-outline" type="button" data-close-dialog autofocus title="{{ __('إغلاق') }}">
            <x-admin.action-icon name="close" /><span class="sr-only">{{ __('إغلاق') }}</span>
        </button>
    </header>

    <section data-step>
        <h3 tabindex="-1">{{ __('١ من ٢ · الخبرة وتصريح العمل') }}</h3>
        @if (filled($application->bio))
            <p dir="auto">{{ $application->bio }}</p>
        @endif

        <div class="applications-review-details">
            <span>{{ __('الخبرة: :years سنة', ['years' => $application->experience_years]) }}</span>
            <span>{{ __('تاريخ التقديم') }} <bdi>{{ $application->applied_at?->toDateString() ?? '—' }}</bdi></span>
            @if ($jordanian)
                <span>{{ __('الجنسية: أردني') }}</span>
                <span>{{ __('الرقم الوطني') }} <bdi>{{ $application->readableNationalNumber() ?: '—' }}</bdi></span>
            @else
                @if ($application->nationality === 'non_jordanian')
                    <span>{{ __('الجنسية: غير أردني') }}</span>
                @endif
                <span>{{ __('انتهاء التصريح') }} <bdi>{{ $application->permit_expiry_date?->toDateString() ?? '—' }}</bdi></span>
                @if ($availablePermits[$application->id])
                    <a href="{{ route('admin.applications.permit', $application) }}" target="_blank" rel="noopener">{{ __('عرض التصريح') }}</a>
                @else
                    <span class="muted">{{ __('التصريح غير متوفر') }}</span>
                @endif
            @endif
        </div>
    </section>

    <section data-step hidden>
        <h3 tabindex="-1">{{ __('٢ من ٢ · القرار') }}</h3>
        @if ($status === 'pending')
            <div class="applications-review-actions">
                @foreach ([
                    'approved' => ['موافقة', 'تأكيد الموافقة', 'هل تريد الموافقة على طلب انضمام :name؟', 'btn-primary', 'check'],
                    'rejected' => ['رفض', 'تأكيد الرفض', 'هل تريد رفض طلب انضمام :name؟', 'btn-danger', 'close'],
                ] as $decision => [$label, $title, $question, $tone, $icon])
                    <button type="button" class="btn {{ $tone }}" data-open-dialog="application-decision-dialog" aria-haspopup="dialog"
                        data-confirm-action="{{ route('admin.admin-applications.'.$decision, $application) }}" data-confirm-method="PUT"
                        data-confirm-title="{{ __($title) }}" data-confirm-label="{{ __($title) }}" data-confirm-message="{{ __($question, ['name' => $name]) }}"
                        @if ($decision === 'approved') data-confirm-review="{{ __($jordanian ? 'راجعت الرقم الوطني وتحققت من مطابقته لهوية صاحب الطلب.' : 'راجعت تصريح العمل وتحققت من اسم صاحب الطلب وصلاحية التصريح.') }}" @endif>
                        <x-admin.action-icon :name="$icon" /> {{ __($label) }}
                    </button>
                @endforeach
            </div>
        @else
            <p>{{ __($statusLabel) }}</p>
        @endif
    </section>

    <footer class="applications-review-actions applications-review-footer">
        <button class="btn btn-outline" type="button" data-step-back hidden>
            <x-admin.action-icon name="previous" /> {{ __('السابق') }}
        </button>
        <button class="btn btn-primary" type="button" data-step-next>
            {{ __('التالي') }} <x-admin.action-icon name="next" />
        </button>
    </footer>
</dialog>

<div class="panel">
    <div class="section-head">
        <div>
            <h2>{{ __('إدارة طلبات الاسترداد') }}</h2>
            <p class="muted">
                {{ __('ابحث عن الطلبات وراجع تفاصيل الاعتراضات.') }}
            </p>
        </div>
    </div>

    <form method="GET"
          action="{{ route('admin.refunds.index') }}"
          class="filter-form">

        <div class="form-grid">
            <div>
                <label for="refund-search">{{ __('البحث') }}</label>

                <input
                    type="search"
                    id="refund-search"
                    name="search"
                    value="{{ request('search') }}"
                    placeholder="{{ __('رقم الحجز، الخدمة، العميل أو مقدم الخدمة') }}"
                >
            </div>

            <div>
                <label for="refund-status">{{ __('حالة الطلب') }}</label>

                <select id="refund-status" name="status">
                    <option value="">{{ __('جميع الحالات') }}</option>

                    @foreach ($statusLabels as $value => $label)
                        <option
                            value="{{ $value }}"
                            @selected(request('status') === $value)
                        >
                            {{ __($label) }}
                        </option>
                    @endforeach
                </select>
            </div>
        </div>

        <div class="moderation-actions">
            <button type="submit" class="admin-action-button btn btn-yellow" title="{{ __('بحث وتصفية') }}">
                <x-admin.action-icon name="search" />
                <span class="sr-only" data-admin-action-label>{{ __('بحث وتصفية') }}</span>
            </button>

            <a href="{{ route('admin.refunds.index') }}"
               class="admin-action-button btn btn-outline" title="{{ __('إعادة تعيين') }}">
                <x-admin.action-icon name="reset" />
                <span class="sr-only" data-admin-action-label>{{ __('إعادة تعيين') }}</span>
            </a>
        </div>
    </form>
</div>

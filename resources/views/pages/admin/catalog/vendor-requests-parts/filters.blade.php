<section class="panel">

    <form
        method="GET"
        action="{{ route('admin.service-requests.index') }}"
        class="requests-filters"
        data-turbo="false"
    >

        <div class="filter-field filter-search">
            <label for="request-search">{{ __('البحث') }}</label>

            <input
                type="search"
                id="request-search"
                name="search"
                value="{{ request('search') }}"
                placeholder="{{ __('اسم الخدمة أو مقدم الخدمة') }}"
            >
        </div>

        <div class="filter-field">
            <label for="request-status">{{ __('حالة الطلب') }}</label>

            <select id="request-status" name="status">
                <option value="">{{ __('جميع الحالات') }}</option>

                <option value="pending"
                    @selected(request('status') === 'pending')>
                    {{ __('قيد المراجعة') }}
                </option>

                <option value="approved"
                    @selected(request('status') === 'approved')>
                    {{ __('مقبول') }}
                </option>

                <option value="rejected"
                    @selected(request('status') === 'rejected')>
                    {{ __('مرفوض') }}
                </option>
            </select>
        </div>

        <div class="filter-actions">
            <button type="submit" class="admin-action-button btn btn-yellow" title="{{ __('بحث') }}">
                <x-admin.action-icon name="search" />
                <span class="sr-only" data-admin-action-label>{{ __('بحث') }}</span>
            </button>

            <a
                href="{{ route('admin.service-requests.index') }}"
                class="admin-action-button btn btn-outline"
             title="{{ __('إعادة تعيين') }}">
                <x-admin.action-icon name="reset" />
                <span class="sr-only" data-admin-action-label>{{ __('إعادة تعيين') }}</span>
            </a>
        </div>

    </form>

    <p class="muted">
        {{ __('عدد الطلبات:') }} {{ $requests->total() }}
    </p>

</section>

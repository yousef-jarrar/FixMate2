@if ($errors->hasAny(['q', 'from', 'to', 'status']))
    <p class="notice" role="alert">{{ __('تحقق من قيمة البحث والتواريخ المختارة. يجب أن يكون تاريخ النهاية مساويًا لتاريخ البداية أو بعده.') }}</p>
@endif
<form method="GET" action="{{ $action }}" class="panel hub-filters">
    @if (!empty($filters['archived']))
        <input type="hidden" name="archived" value="1">
    @endif
    @if (!empty($filters['full']))
        <input type="hidden" name="full" value="1">
    @endif
    <div class="field"><label for="booking-search">{{ __('بحث') }}</label><input id="booking-search" name="q" value="{{ $filters['q'] ?? '' }}" maxlength="100" placeholder="{{ __($placeholder ?? 'اسم الخدمة') }}"></div>
    <div class="field"><label for="booking-from">{{ __('من تاريخ الحجز') }}</label><input id="booking-from" type="date" name="from" value="{{ $filters['from'] ?? '' }}"></div>
    <div class="field"><label for="booking-to">{{ __('إلى تاريخ الحجز') }}</label><input id="booking-to" type="date" name="to" value="{{ $filters['to'] ?? '' }}"></div>
    @isset($labels)
        <div class="field">
            <label for="booking-status">{{ __($statusLabel ?? 'حالة المبلغ') }}</label>
            <select id="booking-status" name="status">
                <option value="">{{ __('جميع الحالات') }}</option>
                @foreach ($labels as $key => $label)
                    <option value="{{ $key }}" @selected(($filters['status'] ?? '') === $key)>{{ __($label) }}</option>
                @endforeach
            </select>
        </div>
    @endisset
    <div class="filter-actions">
        <button class="btn btn-yellow" type="submit">{{ __('تصفية') }}</button>
        <a class="btn btn-outline" href="{{ $action }}">{{ __('مسح') }}</a>
    </div>
</form>

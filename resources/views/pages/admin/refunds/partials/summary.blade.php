<div class="stats-grid">
    <div class="panel">
        <span class="small muted">{{ __('إجمالي الطلبات') }}</span>
        <h2>{{ $stats['total'] ?? 0 }}</h2>
    </div>

    <div class="panel">
        <span class="small muted">{{ __('قيد المراجعة') }}</span>
        <h2>{{ $stats['pending'] ?? 0 }}</h2>
    </div>

    <div class="panel">
        <span class="small muted">{{ __('الطلبات المقبولة') }}</span>
        <h2>{{ $stats['accepted'] ?? 0 }}</h2>
    </div>

    <div class="panel">
        <span class="small muted">{{ __('الطلبات المرفوضة') }}</span>
        <h2>{{ $stats['rejected'] ?? 0 }}</h2>
    </div>
</div>

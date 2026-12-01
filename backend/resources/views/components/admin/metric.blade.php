@props(['label', 'value', 'name', 'icon', 'parameters' => []])

<a href="{{ route($name, $parameters) }}" class="admin-metric-card">
    <span class="admin-tile-icon"><x-admin.action-icon :name="$icon" /></span>
    <span class="admin-metric-content">
        <span>{{ __($label) }}</span>
        <strong><bdi>{{ $value }}</bdi></strong>
    </span>
    <x-admin.action-icon name="next" />
</a>

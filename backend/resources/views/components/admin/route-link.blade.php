@props(['name', 'label', 'icon', 'parameters' => [], 'showLabel' => false])

@if (Route::has($name))
    <a href="{{ route($name, $parameters) }}" {{ $attributes->class(['admin-action-button' => ! $showLabel]) }} title="{{ __($label) }}">
        <x-admin.action-icon :name="$icon" />
        <span @class(['sr-only' => ! $showLabel]) data-admin-action-label>{{ __($label) }}</span>
    </a>
@endif

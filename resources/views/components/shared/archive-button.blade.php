@props(['action', 'message', 'label' => 'حذف'])
@php($adminAction = request()->routeIs('admin.*', 'api.admin.*'))
<button @class(['btn btn-danger btn-sm', 'admin-action-button' => $adminAction]) type="button"
    data-archive-action="{{ $action }}" data-archive-message="{{ $message }}" title="{{ __($label) }}">
    @if ($adminAction)
        <x-admin.action-icon name="archive" />
        <span class="sr-only">{{ __($label) }}</span>
    @else
        {{ __($label) }}
    @endif
</button>

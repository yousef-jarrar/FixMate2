@props(['name'])

@php
    $paths = [
        'add' => 'M12 5v14M5 12h14',
        'menu' => 'M4 6h16M4 12h16M4 18h16',
        'tool' => 'M14 6a5 5 0 0 0-6.8 6.4l-4 4a2.8 2.8 0 0 0 4 4l4-4A5 5 0 0 0 18 10l-3 3-3-3 3-3Z',
        'search' => 'M21 21l-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
        'reset' => 'M3 12a9 9 0 1 1 3 6.7M3 5v7h7',
        'edit' => 'm15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z',
        'delete' => 'M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14M10 10v6m4-6v6',
        'close' => 'm6 6 12 12M18 6 6 18',
        'check' => 'm5 12 4 4L19 6',
        'save' => 'M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 0v6h9V3M7 21v-7h10v7',
        'view' => 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
        'previous' => 'm14 6-6 6 6 6',
        'next' => 'm10 6 6 6-6 6',
        'archive' => 'M4 8h16v13H4zM3 3h18v5H3zm6 9h6',
        'calendar' => 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',
        'power' => 'M12 2v9M18.4 6.6a9 9 0 1 1-12.8 0',
        'more' => 'm6 9 6 6 6-6',
        'users' => 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-6-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm5-4a4 4 0 0 1 0 8',
        'payments' => 'M3 5h18v14H3zM3 10h18m-14 5h4',
        'file' => 'M13 3H5v18h14V9Zm0 0v6h6M8 13h8m-8 4h8',
        'site' => 'M13 4h7v7m0-7-9 9m7 0v7H4V6h7',
        'logout' => 'M10 4H4v16h6m4-12 4 4-4 4m4-4H9',
    ];
@endphp

<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" @class(['admin-action-arrow' => in_array($name, ['previous', 'next'], true)])>
    <path d="{{ $paths[$name] }}" />
</svg>

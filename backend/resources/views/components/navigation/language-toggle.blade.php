@php $nextLocale = app()->isLocale('en') ? 'ar' : 'en'; @endphp
<form class="fm-language-form" method="POST" action="{{ route('language.update', $nextLocale) }}">
    @csrf
    <button class="fm-theme-toggle fm-language-toggle" type="submit" aria-label="{{ $nextLocale === 'en' ? 'Switch to English' : 'التبديل إلى العربية' }}" title="{{ $nextLocale === 'en' ? 'English' : 'العربية' }}">
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle cx="12" cy="12" r="9"/>
            <ellipse cx="12" cy="12" rx="4" ry="9"/>
            <path d="M3 12h18"/>
        </svg>
        <span aria-hidden="true" class="fm-language-code">{{ strtoupper($nextLocale) }}</span>
    </button>
</form>

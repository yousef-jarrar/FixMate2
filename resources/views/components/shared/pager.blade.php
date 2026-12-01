@if ($paginator->hasPages())
    @php($adminPager = request()->routeIs('admin.*', 'api.admin.*'))
    <nav class="hub-pager" aria-label="{{ __('صفحات النتائج') }}">
        @if ($adminPager)
            @if ($paginator->onFirstPage())
                <span class="pager-direction is-disabled" aria-disabled="true" aria-label="{{ __('السابق') }}"><x-admin.action-icon name="previous" /></span>
            @else
                <a class="pager-direction admin-action-button" href="{{ $paginator->previousPageUrl() }}" rel="prev" aria-label="{{ __('السابق') }}" title="{{ __('السابق') }}"><x-admin.action-icon name="previous" /></a>
            @endif
        @elseif ($paginator->onFirstPage())
            <span class="pager-direction is-disabled" aria-disabled="true">@if ($showArrows ?? true)<span aria-hidden="true">→</span> @endif{{ __('السابق') }}</span>
        @else
            <a class="pager-direction" href="{{ $paginator->previousPageUrl() }}" rel="prev">@if ($showArrows ?? true)<span aria-hidden="true">→</span> @endif{{ __('السابق') }}</a>
        @endif
        <div class="pager-numbers">
            @foreach ($elements as $element)
                @if (is_string($element))
                    <span class="pager-gap" aria-hidden="true">{{ $element }}</span>
                @else
                    @foreach ($element as $page => $url)
                        @if ($page === $paginator->currentPage())
                            <span class="pager-current" aria-current="page">{{ $page }}</span>
                        @else
                            <a href="{{ $url }}" aria-label="{{ __('صفحة :page', ['page' => $page]) }}">{{ $page }}</a>
                        @endif
                    @endforeach
                @endif
            @endforeach
        </div>
        @if ($adminPager)
            @if ($paginator->hasMorePages())
                <a class="pager-direction admin-action-button" href="{{ $paginator->nextPageUrl() }}" rel="next" aria-label="{{ __('التالي') }}" title="{{ __('التالي') }}"><x-admin.action-icon name="next" /></a>
            @else
                <span class="pager-direction is-disabled" aria-disabled="true" aria-label="{{ __('التالي') }}"><x-admin.action-icon name="next" /></span>
            @endif
        @elseif ($paginator->hasMorePages())
            <a class="pager-direction" href="{{ $paginator->nextPageUrl() }}" rel="next">{{ __('التالي') }}@if ($showArrows ?? true) <span aria-hidden="true">←</span>@endif</a>
        @else
            <span class="pager-direction is-disabled" aria-disabled="true">{{ __('التالي') }}@if ($showArrows ?? true) <span aria-hidden="true">←</span>@endif</span>
        @endif
    </nav>
@endif

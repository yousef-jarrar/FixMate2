@props(['document' => false])
<span class="file-picker" data-file-picker>
    {{ $slot }}
    <span class="file-picker-display" aria-hidden="true">
        <span class="file-picker-button">{{ $document ? __('اختيار ملف') : __('اختيار صورة') }}</span>
        <bdi class="file-picker-name" data-empty="{{ $document ? __('لم يتم اختيار ملف') : __('لم يتم اختيار صورة') }}">{{ $document ? __('لم يتم اختيار ملف') : __('لم يتم اختيار صورة') }}</bdi>
    </span>
</span>

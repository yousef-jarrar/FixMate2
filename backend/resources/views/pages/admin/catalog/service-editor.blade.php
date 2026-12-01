<dialog id="service-editor" class="hub-dialog service-modal" aria-labelledby="service-editor-title">
    <div class="service-modal-header">
        <h2 id="service-editor-title" data-editor-heading>{{ __('إضافة خدمة جديدة') }}</h2>
        <button type="button" class="admin-action-button service-modal-close" data-close-dialog title="{{ __('إغلاق') }}">
            <x-admin.action-icon name="close" />
            <span class="sr-only">{{ __('إغلاق') }}</span>
        </button>
    </div>
    <form class="service-modal-form" action="{{ route('admin.addServices') }}" method="POST" enctype="multipart/form-data">
        @csrf
        <input type="hidden" name="_method" value="PUT" disabled>
        <label class="field">{{ __('اسم الخدمة') }} <input name="name" maxlength="255" required></label>
        <label class="field">{{ __('القسم') }}
            <select name="category_id" required>
                <option value="">{{ __('اختر القسم') }}</option>
                @foreach ($categories as $category)
                    <option value="{{ $category->id }}">{{ __($category->name) }}</option>
                @endforeach
            </select>
        </label>
        <label class="field">{{ __('الوصف') }} <textarea name="description" rows="4" required></textarea></label>
        <figure class="offer-image-preview" data-editor-preview hidden>
            <img class="offer-image" width="480" height="270" alt="{{ __('الصورة الحالية') }}">
        </figure>
        <label class="field">{{ __('صورة الخدمة') }}
            <x-forms.file-picker>
                <input name="image" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="service-image-help">
            </x-forms.file-picker>
        </label>
        <small id="service-image-help" class="muted">{{ __('JPG أو PNG أو WebP، حتى 2 ميغابايت.') }}</small>
        <div class="service-modal-actions">
            <button type="button" class="admin-action-button services-btn services-btn-neutral" data-close-dialog title="{{ __('إلغاء') }}">
                <x-admin.action-icon name="close" />
                <span class="sr-only">{{ __('إلغاء') }}</span>
            </button>
            <button type="submit" class="admin-action-button services-btn services-btn-primary" title="{{ __('حفظ الخدمة') }}">
                <x-admin.action-icon name="save" />
                <span class="sr-only">{{ __('حفظ الخدمة') }}</span>
            </button>
        </div>
    </form>
</dialog>

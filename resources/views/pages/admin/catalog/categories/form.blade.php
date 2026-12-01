@extends('layouts.app')

@php
    $editing = $category !== null;
    $formAction = $editing ? route('admin.categories.update', $category) : route('admin.categories.store');
    $submitLabel = $editing ? __('حفظ التعديلات') : __('إضافة القسم');
@endphp

@section('title', $editing ? __('تعديل قسم') : __('إضافة قسم'))
@section('page_id', 'admin-categories')
@section('main_class', 'dashboard-content admin-manage')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }} / {{ __('الأقسام') }}</span>
            <h1>{{ $editing ? __('تعديل قسم').' · '.__($category->name) : __('إضافة قسم جديد') }}</h1>
            <p class="page-intro">{{ $editing ? __('اترك حقل الصورة فارغاً إذا لا تريد تغيير الصورة الحالية.') : __('سيظهر القسم للعملاء مباشرة بعد الحفظ.') }}</p>
        </div>
        <x-admin.route-link name="admin.categories" label="رجوع للأقسام" icon="previous" class="btn btn-outline" />
    </div>

    <div class="panel form-panel">
        <form action="{{ $formAction }}" method="POST" enctype="multipart/form-data" data-admin-success-url="{{ route('admin.categories') }}">
            @csrf
            @if ($editing) @method('PUT') @endif

            <div class="field @error('name') has-error @enderror">
                <label for="name">{{ __('اسم القسم') }}</label>
                <input type="text" id="name" name="name" value="{{ old('name', $category?->name) }}" maxlength="255" required>
                @error('name') <span class="field-error" data-admin-field-error>{{ $message }}</span> @enderror
            </div>
            <div class="field @error('description') has-error @enderror">
                <label for="description">{{ __('وصف القسم') }}</label>
                <textarea id="description" name="description" rows="4" maxlength="1000" required>{{ old('description', $category?->description) }}</textarea>
                <span class="field-hint">{{ __('وصف قصير يظهر للعملاء في صفحة الأقسام.') }}</span>
                @error('description') <span class="field-error" data-admin-field-error>{{ $message }}</span> @enderror
            </div>
            <div class="field @error('image') has-error @enderror">
                <label for="image">{{ __($editing ? 'تغيير صورة القسم (اختياري)' : 'صورة القسم') }}</label>
                @if ($editing)
                    <div class="current-image">
                        <x-admin.category-photo :url="$imageUrl" />
                        <span class="field-hint">{{ __('الصورة الحالية') }}</span>
                    </div>
                @endif
                <x-forms.file-picker><input type="file" id="image" name="image" accept=".jpg,.jpeg,.png,.webp" @unless ($editing) required @endunless></x-forms.file-picker>
                <span class="field-hint" id="category-image-hint">{{ __('JPG أو PNG أو WEBP، بحجم أقصى 2 ميغابايت.') }}</span>
                @error('image') <span class="field-error" data-admin-field-error>{{ $message }}</span> @enderror
            </div>

            <div class="form-actions">
                <button type="submit" class="admin-action-button btn btn-yellow" title="{{ $submitLabel }}">
                    <x-admin.action-icon :name="$editing ? 'save' : 'add'" /><span class="sr-only">{{ $submitLabel }}</span>
                </button>
                <x-admin.route-link name="admin.categories" label="إلغاء" icon="close" class="btn btn-outline" />
            </div>
        </form>
    </div>
@endsection

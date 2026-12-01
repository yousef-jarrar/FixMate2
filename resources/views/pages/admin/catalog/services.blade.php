@extends('layouts.app')
@section('title', __('كتالوج الخدمات'))
@section('page_id', 'admin-services')
@section('main_class', 'admin-services-page')
@section('layout_id', 'admin-services')

@section('content')
    <div class="dash-title services-heading">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('كتالوج الخدمات') }}</h1>
            <p class="muted">{{ __('إدارة الخدمات وصورها وأقسامها وحالة ظهورها على الموقع.') }}</p>
        </div>
        <button type="button" class="btn btn-primary" data-open-dialog="service-editor" data-editor-action="{{ route('admin.addServices') }}" data-editor-title="{{ __('إضافة خدمة جديدة') }}">
            <x-admin.action-icon name="add" />
            <span>{{ __('إضافة خدمة جديدة') }}</span>
        </button>
    </div>

    @if (session('success'))
        <div class="services-alert services-alert-success" role="status">{{ session('success') }}</div>
    @endif
    @if (session('error'))
        <div class="services-alert services-alert-error" role="alert">{{ session('error') }}</div>
    @endif
    @if (isset($errors) && $errors->any())
        <ul class="services-alert services-alert-error" role="alert">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
    @endif

    <form data-admin-api-filters class="panel hub-filters" method="GET" action="{{ route('admin.admin-services') }}">
        <div class="field">
            <label for="service-search">{{ __('بحث') }}</label>
            <input id="service-search" name="search" type="search" value="{{ request('search') }}"
                   placeholder="{{ __('اسم الخدمة أو القسم') }}">
        </div>
        <div class="field">
            <label for="service-filter-category">{{ __('القسم') }}</label>
            <select id="service-filter-category" name="category_id">
                <option value="">{{ __('كل الأقسام') }}</option>
                @foreach ($categories as $category)
                    <option value="{{ $category->id }}" @selected(request('category_id') == $category->id)>{{ __($category->name) }}</option>
                @endforeach
            </select>
        </div>
        <div class="field">
            <label for="service-filter-status">{{ __('الحالة') }}</label>
            <select id="service-filter-status" name="status">
                <option value="">{{ __('كل الحالات') }}</option>
                <option value="active" @selected(request('status') === 'active')>{{ __('نشط') }}</option>
                <option value="inactive" @selected(request('status') === 'inactive')>{{ __('غير نشط') }}</option>
            </select>
        </div>
        <button class="admin-action-button btn btn-yellow" type="submit" title="{{ __('بحث') }}">
            <x-admin.action-icon name="search" />
            <span class="sr-only" data-admin-action-label>{{ __('بحث') }}</span>
        </button>
    </form>
    <section class="panel services-panel" aria-label="{{ __('الخدمات الموجودة') }}">
        <div class="services-panel-heading">
            <div>
                <h2>{{ __('الخدمات الموجودة') }}</h2>
                <p class="muted">{{ __('استعرض الخدمات وتحكّم بحالة كل خدمة.') }}</p>
            </div>
        </div>

        <div data-admin-api-results>
            @include('pages.admin.catalog.services-results')
        </div>
    </section>
    @include('pages.admin.catalog.service-editor')
@endsection

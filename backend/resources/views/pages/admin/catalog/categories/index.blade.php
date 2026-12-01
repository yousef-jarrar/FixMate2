@extends('layouts.app')

@section('title', __('الأقسام'))
@section('page_id', 'admin-categories')
@section('main_class', 'dashboard-content admin-manage')

@push('styles')
    <x-shared.public-stylesheet file="admin-management.css" />
@endpush

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('الأقسام') }}</h1>
            <p class="page-intro">{{ __('إدارة أقسام الخدمات التي تظهر للعملاء في الموقع.') }}</p>
        </div>
        <x-admin.route-link name="admin.categories.create" label="إضافة قسم جديد" icon="add" class="btn btn-primary" :show-label="true" />
    </div>

    @include('pages.admin.partials.flash-messages')
    @error('q') <p class="admin-alert admin-alert-error" role="alert">{{ $message }}</p> @enderror

    <form id="category-search-form" method="GET" action="{{ route('admin.categories') }}" class="panel hub-filters" data-admin-api-filters>
        <div class="field">
            <label for="category-search">{{ __('بحث باسم القسم') }}</label>
            <input id="category-search" type="search" name="q" value="{{ $search }}" maxlength="100" placeholder="{{ __('مثال: سباكة') }}">
        </div>
        <div class="filter-actions">
            <button class="admin-action-button btn btn-yellow" type="submit" title="{{ __('بحث') }}">
                <x-admin.action-icon name="search" /><span class="sr-only">{{ __('بحث') }}</span>
            </button>
            <x-admin.route-link name="admin.categories" label="مسح" icon="reset" class="btn btn-outline" />
        </div>
    </form>

    <div data-category-results data-admin-api-results>
        @include('pages.admin.catalog.categories.results')
    </div>
@endsection

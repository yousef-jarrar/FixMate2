@extends('layouts.app')

@section('title', __('طلبات إضافة الخدمات'))
@section('page_id', 'admin-service-requests')


@section('main_class', 'admin-request-review')
@section('layout_id', 'admin-service-requests')

@section('content')
    <div class="requests-heading">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('طلبات إضافة الخدمات') }}</h1>
            <p class="muted">
                {{ __('مراجعة خدمات مقدمي الخدمات والموافقة عليها أو رفضها.') }}
            </p>
        </div>
    </div>

    @if (session('success'))
        <div class="admin-alert admin-alert-success" role="status">
            {{ session('success') }}
        </div>
    @endif

    @if (session('error'))
        <div class="admin-alert admin-alert-error" role="alert">
            {{ session('error') }}
        </div>
    @endif

    @if (isset($errors) && $errors->any())
        <div class="admin-alert admin-alert-error" role="alert">
            <ul>
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    @include('pages.admin.catalog.vendor-requests-parts.filters')

    @include('pages.admin.catalog.vendor-requests-parts.request-list')

    @if ($requests->hasPages())

        <div class="requests-pagination" data-turbo="false">
            {{ $requests->onEachSide(1)->links('components.shared.pager') }}
        </div>

    @endif
@endsection

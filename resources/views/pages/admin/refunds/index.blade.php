@extends('layouts.app')

@section('title', __('طلبات الاسترداد'))
@section('page_id', 'admin-refunds')
@section('main_class', 'refunds-page')
@section('layout_class', 'admin-refunds')
@section('layout_id', 'admin-refunds')

@section('content')
    @php
            $statusLabels = [
                'pending' => 'قيد المراجعة',
                'accepted' => 'مقبول',
                'rejected' => 'مرفوض',
            ];
        @endphp

    @if (session('status'))
        <p class="notice" role="status">{{ session('status') }}</p>
    @endif

    @if (isset($errors) && $errors->any())
        <div class="notice" role="alert">
            @foreach ($errors->all() as $error)
                <p>{{ $error }}</p>
            @endforeach
        </div>
    @endif

    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('طلبات الاسترداد') }}</h1>
            <p class="muted">
                {{ __('مراجعة اعتراضات العملاء المقدمة خلال 24 ساعة من إكمال الخدمة.') }}
            </p>
        </div>
    </div>

    @include('pages.admin.refunds.partials.summary')

    @include('pages.admin.refunds.partials.filters')

    @include('pages.admin.refunds.partials.table')

    @include('pages.admin.refunds.partials.details')
@endsection

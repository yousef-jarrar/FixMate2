@extends('layouts.app')
@section('title', __('التقييمات'))
@section('page_id', 'admin-reviews')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('التقييمات') }}</h1>
        </div>
    </div>

    @if(session('success'))
        <div class="alert alert-success" style="background: #e6f9e6; color: #1e7e34; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #c3e6cb;">
            {{ session('success') }}
        </div>
    @endif

    <div class="panel" style="background: var(--surface); border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 6px;">{{ __('التقييمات') }}</h3>
        <p class="muted" style="margin-top: 0; margin-bottom: 20px;">{{ __('مراجعة التقييمات وحذف المخالف منها أو تغيير حالة ظهوره.') }}</p>

        <div class="table-wrap">
            <table style="width: 100%; border-collapse: collapse; text-align: right;">
                <thead>
                    <tr style="border-bottom: 1px solid var(--line); color: var(--muted); font-size: 0.9rem;">
                        <th >{{ __('الرقم') }}</th>
                        <th >{{ __('العميل') }}</th>
                        <th >{{ __('الفني') }}</th>
                        <th >{{ __('التقييم') }}</th>
                        <th >{{ __('التعليق') }}</th>
                        <th >{{ __('الحالة') }}</th>
                        <th >{{ __('الإجراء') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($reviews as $review)
                        <tr style="border-bottom: 1px solid #f8fafc; font-size: 0.92rem;">
                            <td style=" color: var(--muted);">
                                {{ $loop->iteration + ($reviews->currentPage() - 1) * $reviews->perPage() }}
                            </td>
                            <td style=" font-weight: 500;">
                                {{ $review->reviewer->first_name  ?? __('مستخدم محذوف') }}
                                {{ $review->reviewer->last_name  ?? __('مستخدم محذوف') }}
                            </td>
                            <td style=" color: var(--ink-2);">
                                {{ $review->reviewedUser->first_name  ?? __('فني محذوف') }}
                                {{ $review->reviewedUser->last_name  ?? __('فني محذوف') }}
                            </td>
                            <td >
                                <span style="color: #f59e0b; font-weight: bold; letter-spacing: 1px;">
                                    {{ str_repeat('★', $review->rating) }}{{ str_repeat('☆', 5 - $review->rating) }}
                                </span>
                            </td>
                            <td style=" color: var(--muted); max-width: 260px;">
                                <div>{{ $review->comment ?? __('لا يوجد تعليق') }}</div>
                            </td>
                            <td >
                                @if($review->is_active)
                                    <span style="background: #dcfce7; color: #15803d; padding: 4px 16px; border-radius: 9999px; font-size: 0.82rem; font-weight: bold; display: inline-block;">
                                        {{ __('فعال') }}
                                    </span>
                                @else
                                    <span style="background: #fee2e2; color: #b91c1c; padding: 4px 16px; border-radius: 9999px; font-size: 0.82rem; font-weight: bold; display: inline-block;">
                                        {{ __('معطل') }}
                                    </span>
                                @endif
                            </td>
                            <td >
                                <div style="display: flex; gap: 8px; align-items: center;">

    <form action="{{ route('admin.reviews.update', $review->id) }}" method="POST" style="margin: 0;">
        @csrf
        @method('PUT')
        <input type="hidden" name="is_active" value="{{ $review->is_active ? '0' : '1' }}">
        <button type="submit" 
title="{{ $review->is_active ? __('إخفاء التقييم') : __('تفعيل وإظهار التقييم') }}" class="admin-action-button btn btn-outline" aria-label="{{ $review->is_active ? __('إخفاء التقييم') : __('تفعيل وإظهار التقييم') }}">
<x-admin.action-icon name="view" />
        </button>
    </form>

                                    <button class="admin-action-button btn btn-danger" type="button"
    data-archive-action="{{ route('admin.reviews.destroy', $review->id) }}"
    data-archive-message="{{ __('سيتم حذف هذا التقييم نهائياً.') }}"
    title="{{ __('حذف التقييم') }}">
    <x-admin.action-icon name="delete" />
    <span class="sr-only">{{ __('حذف التقييم') }}</span>
</button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="7" style="text-align: center; color: #94a3b8;">
                                {{ __('لا توجد تقييمات مسجلة في النظام حتى الآن.') }}
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

       {{ $reviews->onEachSide(1)->links('components.shared.pager') }}
    </div>
@endsection

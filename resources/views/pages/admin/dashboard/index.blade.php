@extends('layouts.app')

@section('title', __('لوحة الإدارة'))
@section('page_id', 'admin-dashboard')
@section('main_class', 'admin-overview')

@section('content')
    <header class="admin-page-heading">
        <div>
            <h1>{{ __('نظرة عامة') }}</h1>
            <p>{{ __('تابع الحجوزات والمدفوعات والطلبات التي تحتاج مراجعة.') }}</p>
        </div>
        <a href="{{ route('admin.bookings.index') }}" class="btn btn-primary">
            <x-admin.action-icon name="calendar" />
            {{ __('عرض الحجوزات') }}
        </a>
    </header>

    <section class="admin-revenue" aria-labelledby="admin-paid-heading">
        <div class="admin-revenue-value">
            <span class="admin-tile-icon"><x-admin.action-icon name="payments" /></span>
            <h2 id="admin-paid-heading">{{ __('إجمالي المدفوعات المحصّلة') }}</h2>
            <bdi class="admin-revenue-amount">{{ number_format($stats['paidAmount'], 2) }} JOD</bdi>
        </div>
        <a href="{{ route('admin.payments.index') }}" class="btn admin-revenue-link">
            {{ __('عرض المدفوعات') }}
            <x-admin.action-icon name="next" />
        </a>
    </section>

    <section class="admin-overview-metrics" aria-label="{{ __('مؤشرات تشغيلية') }}">
        <x-admin.metric label="إجمالي الحجوزات" :value="number_format($stats['bookings'])"
            name="admin.bookings.index" icon="calendar" />
        <x-admin.metric label="الفنيون" :value="number_format($stats['vendors'])"
            name="admin.admin.Users" :parameters="['role' => 'vendor']" icon="tool" />
        <x-admin.metric label="إجمالي المستخدمين" :value="number_format($stats['users'])"
            name="admin.admin.Users" icon="users" />
    </section>

    <div class="admin-overview-grid">
        <section class="panel admin-chart-card" aria-labelledby="admin-booking-chart">
            <div class="admin-chart-heading">
                <div>
                    <h2 id="admin-booking-chart">{{ __('حركة الحجوزات') }}</h2>
                    <p>{{ __('الحجوزات خلال آخر 7 أيام') }}</p>
                </div>
                <strong class="admin-chart-total"><bdi>{{ number_format($weekTotal) }}</bdi></strong>
            </div>
            <ul class="admin-booking-chart" aria-label="{{ __('عدد الحجوزات الجديدة لكل يوم') }}">
                @foreach ($bookingBars as $bar)
                    <li style="--bar-size: {{ $bar['percentage'] }}%">
                        <bdi class="admin-bar-count">{{ $bar['count'] }}</bdi>
                        <span class="admin-bar-track" aria-hidden="true"><span></span></span>
                        <bdi class="admin-bar-date">{{ $bar['label'] }}</bdi>
                    </li>
                @endforeach
            </ul>
        </section>

        <section class="panel admin-review-queue" aria-labelledby="admin-review-heading">
            <div class="admin-chart-heading">
                <div>
                    <h2 id="admin-review-heading">{{ __('الطلبات قيد المراجعة') }}</h2>
                </div>
            </div>
            <ul>
                @foreach ([
                    ['admin.admin-applications', 'طلبات انضمام الفنيين', $stats['pendingVendors'], 'users'],
                    ['admin.service-requests.index', 'اعتماد الخدمات', $pendingServiceRequests, 'tool'],
                    ['admin.refunds.index', 'طلبات الاسترداد', $stats['pendingRefunds'], 'payments'],
                ] as [$name, $label, $count, $icon])
                    <li>
                        <a href="{{ route($name, ['status' => 'pending']) }}">
                            <span class="admin-tile-icon"><x-admin.action-icon :name="$icon" /></span>
                            <span>{{ __($label) }}</span>
                            <strong><bdi>{{ number_format($count) }}</bdi></strong>
                            <x-admin.action-icon name="next" />
                        </a>
                    </li>
                @endforeach
            </ul>
        </section>
    </div>

    <section class="panel admin-section admin-status-card" aria-labelledby="admin-status-heading">
        <div class="admin-section-heading">
            <h2 id="admin-status-heading">{{ __('توزيع حالات الحجوزات') }}</h2>
            <x-admin.route-link name="admin.bookings.index" label="عرض الحجوزات" icon="calendar" class="admin-section-link" />
        </div>
        @if ($statusBars)
            <ul class="admin-status-chart">
                @foreach ($statusBars as $bar)
                    <li style="--bar-size: {{ $bar['percentage'] }}%">
                        <span>{{ __($bar['label']) }}</span>
                        <strong><bdi>{{ $bar['count'] }}</bdi></strong>
                        <span class="admin-status-track" aria-hidden="true"><span></span></span>
                    </li>
                @endforeach
            </ul>
        @else
            <p class="muted">{{ __('لا توجد حجوزات حالياً.') }}</p>
        @endif
    </section>

    <div class="admin-feed-grid" id="overview-activity">
        @foreach (['reviews' => 'أحدث التقييمات', 'refunds' => 'أحدث طلبات الاسترداد'] as $type => $title)
            @include('pages.admin.dashboard.partials.activity', $activity[$type] + ['title' => $title, 'type' => $type])
        @endforeach
    </div>

    <section class="panel admin-section">
        <div class="admin-section-heading">
            <h2>{{ __('أحدث المستخدمين') }}</h2>
            <x-admin.route-link name="admin.admin.Users" label="عرض المستخدمين" icon="users" class="admin-section-link" />
        </div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="{{ __('أحدث المستخدمين') }}">
            <table>
                <thead>
                    <tr>
                        <th scope="col">{{ __('الاسم') }}</th>
                        <th scope="col">{{ __('البريد الإلكتروني') }}</th>
                        <th scope="col">{{ __('الدور') }}</th>
                        <th scope="col">{{ __('تاريخ التسجيل') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($latestUsers as $user)
                        <tr>
                            <td>{{ $user->first_name }} {{ $user->last_name }}</td>
                            <td><bdi>{{ $user->email }}</bdi></td>
                            <td>{{ __(['admin' => 'أدمن', 'customer' => 'عميل', 'vendor' => 'فني'][$user->role] ?? $user->role) }}</td>
                            <td><bdi>{{ $user->created_at?->format('Y-m-d') ?? '—' }}</bdi></td>
                        </tr>
                    @empty
                        <tr><td colspan="4">{{ __('لا يوجد مستخدمون بعد.') }}</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </section>

    <section class="panel admin-section">
        <div class="admin-section-heading">
            <h2>{{ __('أحدث طلبات انضمام الفنيين') }}</h2>
            <x-admin.route-link name="admin.admin-applications" label="عرض الطلبات" icon="view" class="admin-section-link" />
        </div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="{{ __('أحدث طلبات انضمام الفنيين') }}">
            <table>
                <thead>
                    <tr>
                        <th scope="col">{{ __('الفني') }}</th>
                        <th scope="col">{{ __('نوع العمل') }}</th>
                        <th scope="col">{{ __('الحالة') }}</th>
                        <th scope="col">{{ __('تاريخ التقديم') }}</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($latestVendorApplications as $application)
                        <tr>
                            <td>{{ $application->user?->first_name ?? '—' }} {{ $application->user?->last_name }}</td>
                            <td>{{ __($application->work_type) }}</td>
                            <td>{{ __(['pending' => 'قيد المراجعة', 'approved' => 'مقبولة', 'rejected' => 'مرفوضة'][$application->application_status] ?? $application->application_status) }}</td>
                            <td><bdi>{{ $application->applied_at?->format('Y-m-d') ?? '—' }}</bdi></td>
                        </tr>
                    @empty
                        <tr><td colspan="4">{{ __('لا توجد طلبات انضمام بعد.') }}</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </section>
@endsection

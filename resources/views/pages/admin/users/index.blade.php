@extends('layouts.app')

@section('title', __('المستخدمون'))
@section('page_id', 'admin-users')
@section('main_class', 'dashboard-content')

@section('content')
    <div class="dash-title">
        <div>
            <span class="small muted">{{ __('لوحة الإدارة') }}</span>
            <h1>{{ __('المستخدمون') }}</h1>
        </div>
        @env('local')
            <span class="demo">{{ __('بيانات تجريبية') }}</span>
        @endenv
    </div>

    @include('pages.admin.partials.flash-messages')

    @if (isset($errors) && $errors->any())
        <div class="admin-alert admin-alert-error" role="alert">
            <ul>
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <section class="panel" aria-labelledby="users-table-heading">
        <h2 id="users-table-heading" class="sr-only">{{ __('المستخدمون') }}</h2>
        <p>{{ __('إدارة حسابات العملاء والفنيين وحالة الحساب.') }}</p>

        <form method="GET" action="{{ route('admin.admin.Users') }}" class="admin-users-filters">
            <div class="admin-filter-field admin-search-field">
                <label for="userSearch">{{ __('البحث عن مستخدم') }}</label>
                <input type="search" id="userSearch" name="search" value="{{ $filters['search'] ?? '' }}" placeholder="{{ __('ابحث بالاسم أو البريد الإلكتروني...') }}">
            </div>

            @php
                $roles = ['customer' => 'عميل', 'vendor' => 'فني', 'admin' => 'أدمن'];
                $genders = ['male' => 'ذكر', 'female' => 'أنثى'];
                $statuses = ['active' => 'فعال', 'inactive' => 'غير فعال'];
            @endphp
            @foreach (['role' => ['الدور', 'جميع الأدوار', $roles], 'gender' => ['الجنس', 'جميع الأجناس', $genders], 'status' => ['الحالة', 'جميع الحالات', $statuses]] as $field => [$label, $all, $options])
                <div class="admin-filter-field">
                    <label for="user-filter-{{ $field }}">{{ __($label) }}</label>
                    <select id="user-filter-{{ $field }}" name="{{ $field }}">
                        <option value="">{{ __($all) }}</option>
                        @foreach ($options as $key => $value)
                            <option value="{{ $key }}" @selected(($filters[$field] ?? null) === $key)>{{ __($value) }}</option>
                        @endforeach
                    </select>
                </div>
            @endforeach

            <div class="admin-filter-actions">
                <button type="submit" class="admin-action-button btn btn-primary" title="{{ __('بحث') }}">
                    <x-admin.action-icon name="search" />
                    <span class="sr-only">{{ __('بحث') }}</span>
                </button>
                <x-admin.route-link name="admin.admin.Users" label="إعادة ضبط" icon="reset" class="btn btn-outline" />
            </div>
        </form>

        <div class="table-wrap" tabindex="0" role="region" aria-labelledby="users-table-heading">
            <table class="admin-users-table">
                <thead>
                    <tr>
                        @foreach (['الرقم', 'الاسم', 'الحالة', 'الجنس', 'البريد الإلكتروني', 'الصلاحيات', 'الإجراءات'] as $heading)
                            <th scope="col">{{ __($heading) }}</th>
                        @endforeach
                    </tr>
                </thead>
                <tbody>
                    @forelse ($users as $user)
                        @php
                            $name = $user->first_name.' '.$user->last_name;
                            $active = $user->status === 'active';
                            $statusLabel = __($active ? 'تعطيل المستخدم' : 'تفعيل المستخدم');
                        @endphp
                        <tr>
                            <td>{{ $users->firstItem() + $loop->index }}</td>
                            <td><a href="{{ route('users.profile.show', $user) }}">{{ $name }}</a></td>
                            <td><span @class(['user-status', 'status-active' => $active, 'status-inactive' => ! $active])>{{ __($statuses[$user->status] ?? 'معلّق') }}</span></td>
                            <td>{{ __($genders[$user->gender]) }}</td>
                            <td><bdi>{{ $user->email }}</bdi></td>
                            <td>{{ __($roles[$user->role]) }}</td>
                            <td>
                                <div class="user-actions">
                                    <button type="button" @class(['admin-action-button action-btn', 'deactivate-btn' => $active, 'activate-btn' => ! $active])
                                        aria-label="{{ $statusLabel }}" title="{{ $statusLabel }}" aria-haspopup="dialog" data-open-dialog="user-action-dialog"
                                        data-confirm-action="{{ route('admin.users.toggle-status', $user) }}" data-confirm-method="PUT" data-confirm-status="{{ $active ? 'inactive' : 'active' }}"
                                        data-confirm-title="{{ $statusLabel }}" data-confirm-label="{{ __('تأكيد') }}"
                                        data-confirm-message="{{ __($active ? 'هل أنت متأكد من تعطيل المستخدم :name؟' : 'هل أنت متأكد من تفعيل المستخدم :name؟', ['name' => $name]) }}">
                                        <x-admin.action-icon name="power" />
                                    </button>
                                    <button type="button" class="admin-action-button action-btn delete-btn" aria-label="{{ __('حذف المستخدم') }}" title="{{ __('حذف المستخدم') }}"
                                        aria-haspopup="dialog" data-open-dialog="user-action-dialog" data-confirm-action="{{ route('admin.users.destroy', $user) }}" data-confirm-method="DELETE"
                                        data-confirm-title="{{ __('تأكيد حذف المستخدم') }}" data-confirm-label="{{ __('تأكيد الحذف') }}"
                                        data-confirm-message="{{ __('هل أنت متأكد من حذف المستخدم :name؟', ['name' => $name]) }}">
                                        <x-admin.action-icon name="delete" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="empty-users">{{ __('لا يوجد مستخدمون حاليًا') }}</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        {{ $users->onEachSide(1)->links('components.shared.pager') }}
    </section>
@endsection

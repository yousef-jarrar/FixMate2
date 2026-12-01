<div class="panel">
    <div class="panel-head">
        <h3>{{ __('قائمة الأقسام') }}</h3>
        <span class="results-count">
            @if ($search !== '')
                {{ __('النتائج: :matches من :total', ['matches' => $categories->total(), 'total' => $totalCategories]) }}
            @else
                {{ trans_choice('الأقسام النشطة: :count', $totalCategories) }}
            @endif
        </span>
    </div>

    <div class="table-wrap" tabindex="0" role="region" aria-label="{{ __('قائمة الأقسام') }}">
        <table>
            <thead>
                <tr>
                    <th scope="col">{{ __('الرقم') }}</th>
                    <th scope="col">{{ __('القسم') }}</th>
                    <th scope="col">{{ __('الخدمات النشطة') }}</th>
                    <th scope="col">{{ __('الحالة') }}</th>
                    <th scope="col">{{ __('الإجراءات') }}</th>
                </tr>
            </thead>

            <tbody id="category-rows">
                @forelse ($categories as $category)
                    <tr data-category-id="{{ $category->id }}">
                        <td>#{{ $category->id }}</td>
                        <td>
                            <div class="category-cell">
                                <x-admin.category-photo :url="$imageUrls[$category->id]" />
                                <div>
                                    <span class="cell-title">{{ __($category->name) }}</span>
                                    <span class="cell-sub">{{ \Illuminate\Support\Str::limit(__($category->description), 60) }}</span>
                                </div>
                            </div>
                        </td>
                        <td data-services-count>{{ $category->services_count }}</td>
                        <td><span class="pill green">{{ __('نشط') }}</span></td>
                        <td>
                            <div class="row-actions">
                                <a href="{{ route('admin.categories.edit', $category) }}" class="admin-action-button btn btn-outline btn-sm" title="{{ __('تعديل') }}">
                                    <x-admin.action-icon name="edit" />
                                    <span class="sr-only" data-admin-action-label>{{ __('تعديل') }}</span>
                                </a>
                                <x-shared.archive-button
                                    :action="route('admin.categories.destroy', $category)"
                                    :message="__('هل تريد حذف قسم :name؟ سيختفي القسم من الموقع، وتبقى الخدمات والحجوزات المرتبطة به محفوظة.', ['name' => $category->name])"
                                    label="حذف" />
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="5">
                            <div class="empty-state">
                                @if ($search !== '')
                                    <strong>{{ __('لا توجد أقسام مطابقة للبحث') }}</strong>
                                    {{ __('جرّب كلمة بحث أخرى أو امسح البحث.') }}
                                @else
                                    <strong>{{ __('لا توجد أقسام بعد') }}</strong>
                                    {{ __('ابدأ بإضافة أول قسم من زر "إضافة قسم جديد".') }}
                                @endif
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>

<div id="category-pagination">
    {{ $categories->onEachSide(1)->links('components.shared.pager') }}
</div>

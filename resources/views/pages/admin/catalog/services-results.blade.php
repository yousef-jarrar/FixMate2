<p class="services-count">{{ trans_choice('عدد الخدمات: :count', $services->total()) }}</p>
                <div class="services-grid">
                    @forelse (($services ?? collect()) as $service)
                        @php
                            $serviceImage = $service->display_image_url;
                            $isDisabled = !$service->is_active;
                        @endphp
                        <article class="service-card">
                            <div class="service-card-image">
                            @if ($serviceImage)
                                <img
                                    src="{{ $serviceImage }}"
                                    alt="{{ __('صورة خدمة :name', ['name' => __($service->name)]) }}"
                                    loading="lazy"
                                >
                            @endif
                            </div>
                            <div class="service-card-content">
                                <span class="service-category">{{ __($service->category->name ?? __('بدون قسم')) }}</span>
                                <h3>{{ __($service->name) }}</h3>
                                <p class="service-description">{{ __($service->description ?: __('لا يوجد وصف لهذه الخدمة.')) }}</p>
                                <div class="service-card-actions">
                                    <button type="button" class="admin-action-button services-btn services-btn-edit"
                                        data-open-dialog="service-editor"
                            data-editor-action="{{ route('admin.editServices', $service) }}" data-editor-method="PUT"
                            data-editor-title="{{ __('تعديل الخدمة') }}"
                            data-editor-name="{{ __($service->name) }}"
                            data-editor-description="{{ __($service->description) }}"
                            data-editor-category="{{ $service->category_id }}"
                            data-editor-image="{{ $serviceImage }}" title="{{ __('تعديل') }}">
                                        <x-admin.action-icon name="edit" />
                                        <span class="sr-only" data-admin-action-label>{{ __('تعديل') }}</span>
                                    </button>
                                    <button type="button"
                                     class="admin-action-button services-btn services-btn-toggle {{ $isDisabled ? 'services-btn-deactivate' : 'services-btn-activate' }}"
                                     data-open-dialog="service-status-dialog"
                         data-confirm-action="{{ route('admin.toggleServices', $service) }}" data-confirm-method="PUT"
                         data-confirm-status="{{ (int) $isDisabled }}" data-confirm-positive="{{ $isDisabled ? 'true' : 'false' }}"
                         data-confirm-title="{{ __('تغيير حالة الخدمة') }}"
                         data-confirm-message="{{ __($isDisabled ? 'هل تريد تفعيل هذه الخدمة؟' : 'هل تريد تعطيل هذه الخدمة؟') }}"
                         data-confirm-label="{{ __('تأكيد') }}" title="{{ $isDisabled ? __('تفعيل') : __('تعطيل') }}">
                                        <x-admin.action-icon name="power" />
                                        <span class="sr-only" data-admin-action-label>{{ $isDisabled ? __('تفعيل') : __('تعطيل') }}</span>
                                    </button>
                                    <button type="button" class="admin-action-button services-btn services-btn-delete"
                                        data-archive-action="{{ route('admin.deleteServices', $service) }}"
                            data-archive-message="{{ __('هل تريد أرشفة هذه الخدمة؟') }}" title="{{ __('حذف') }}">
                                        <x-admin.action-icon name="delete" />
                                        <span class="sr-only" data-admin-action-label>{{ __('حذف') }}</span>
                                    </button>
                                </div>
                            </div>
                        </article>
                    @empty
                        <div class="services-empty">
                            @if (request()->anyFilled(['search', 'category_id', 'status']))
                                <h3>{{ __('لا توجد خدمات تطابق البحث والفلاتر') }}</h3>
                                <p class="muted">{{ __('جرّب تغيير القسم أو الحالة، أو امسح الفلاتر للعودة إلى كل الخدمات.') }}</p>
                                <a class="admin-action-button services-btn services-btn-primary" href="{{ route('admin.admin-services') }}" title="{{ __('مسح الفلاتر') }}">
                                    <x-admin.action-icon name="reset" />
                                    <span class="sr-only" data-admin-action-label>{{ __('مسح الفلاتر') }}</span>
                                </a>
                            @else
                                <h3>{{ __('لا توجد خدمات لعرضها') }}</h3>
                                <p class="muted">{{ __('يمكنك إضافة أول خدمة من الزر الموجود أعلى الصفحة.') }}</p>
                                <button type="button" class="admin-action-button services-btn services-btn-primary" data-open-dialog="service-editor" data-editor-action="{{ route('admin.addServices') }}" data-editor-title="{{ __('إضافة خدمة جديدة') }}" title="{{ __('إضافة خدمة') }}">
                                    <x-admin.action-icon name="add" />
                                    <span class="sr-only" data-admin-action-label>{{ __('إضافة خدمة') }}</span>
                                </button>
                            @endif
                        </div>
                    @endforelse
                </div>

                @if (isset($services) && method_exists($services, 'links'))
                    <div class="services-pagination" data-turbo="false">
                        {{ $services->onEachSide(1)->links('components.shared.pager') }}
                    </div>
                @endif

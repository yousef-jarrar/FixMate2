<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceCatalogRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\Service;
use App\Services\Admin\ServiceCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class ServiceCatalogController extends Controller
{
    public function index(ServiceCatalogRequest $request, ServiceCatalog $catalog): JsonResponse
    {
        $data = $catalog->pageData($request->validated());
        $services = $data['services']->withPath(route('admin.admin-services'));

        return AdminPageResponse::page('pages.admin.catalog.services-results', $data, $services->toArray());
    }

    public function store(ServiceCatalogRequest $request, ServiceCatalog $catalog): JsonResponse
    {
        return AdminPageResponse::json(['data' => $catalog->save($request->validated()), 'message' => __('تمت إضافة الخدمة بنجاح')], 201);
    }

    public function update(ServiceCatalogRequest $request, Service $service, ServiceCatalog $catalog): JsonResponse
    {
        return AdminPageResponse::json(['data' => $catalog->save($request->validated(), $service), 'message' => __('تم تعديل الخدمة بنجاح')]);
    }

    public function toggle(ServiceCatalogRequest $request, Service $service, ServiceCatalog $catalog): JsonResponse
    {
        $record = $catalog->updateStatus($service, $request->boolean('is_active'));

        return AdminPageResponse::json(['data' => $record, 'message' => __($record->is_active ? 'تم تفعيل الخدمة بنجاح' : 'تم تعطيل الخدمة بنجاح')]);
    }

    public function destroy(Service $service, ServiceCatalog $catalog): Response
    {
        $catalog->archive($service);

        return response()->noContent();
    }
}

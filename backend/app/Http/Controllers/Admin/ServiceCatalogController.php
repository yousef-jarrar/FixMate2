<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceCatalogRequest;
use App\Models\Service;
use App\Services\Admin\ServiceCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ServiceCatalogController extends Controller
{
    public function index(ServiceCatalogRequest $request, ServiceCatalog $catalog): View
    {
        return view('pages.admin.catalog.services', $catalog->pageData($request->validated()));
    }

    public function store(ServiceCatalogRequest $request, ServiceCatalog $catalog): RedirectResponse
    {
        $catalog->save($request->validated());

        return back()->with('success', __('تمت إضافة الخدمة بنجاح'));
    }

    public function update(ServiceCatalogRequest $request, Service $service, ServiceCatalog $catalog): RedirectResponse
    {
        $catalog->save($request->validated(), $service);

        return back()->with('success', __('تم تعديل الخدمة بنجاح'));
    }

    public function toggle(Service $service, ServiceCatalog $catalog): RedirectResponse
    {
        $record = $catalog->updateStatus($service);

        return back()->with('success', __($record->is_active ? 'تم تفعيل الخدمة بنجاح' : 'تم تعطيل الخدمة بنجاح'));
    }

    public function destroy(Service $service, ServiceCatalog $catalog): RedirectResponse
    {
        $catalog->archive($service);

        return back()->with('success', __('تم حذف الخدمة بنجاح'));
    }

    public function image(Service $service, ServiceCatalog $catalog): StreamedResponse
    {
        return $catalog->image($service);
    }
}

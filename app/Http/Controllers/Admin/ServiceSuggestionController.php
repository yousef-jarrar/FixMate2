<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceSuggestionRequest;
use App\Models\VendorService;
use App\Services\Admin\ServiceSuggestions;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ServiceSuggestionController extends Controller
{
    public function index(ServiceSuggestionRequest $request, ServiceSuggestions $suggestions): View
    {
        return view('pages.admin.catalog.vendor-requests', $suggestions->pageData($request->validated()));
    }

    public function decide(ServiceSuggestionRequest $request, VendorService $offer, ServiceSuggestions $suggestions): RedirectResponse
    {
        return redirect()->route('admin.service-requests.index')->with('success', $suggestions->decide($offer, $request->validated()));
    }

    public function image(VendorService $offer, ServiceSuggestions $suggestions): StreamedResponse
    {
        return $suggestions->image($offer);
    }
}

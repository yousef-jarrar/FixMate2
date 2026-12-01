<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceSuggestionRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\VendorService;
use App\Services\Admin\ServiceSuggestions;
use Illuminate\Http\JsonResponse;

class ServiceSuggestionController extends Controller
{
    public function index(ServiceSuggestionRequest $request, ServiceSuggestions $suggestions): JsonResponse
    {
        return AdminPageResponse::records('pages.admin.catalog.vendor-requests', $suggestions->pageData($request->validated()), 'requests', 'admin.service-requests.index');
    }

    public function decide(ServiceSuggestionRequest $request, VendorService $offer, ServiceSuggestions $suggestions): JsonResponse
    {
        return AdminPageResponse::json(['message' => $suggestions->decide($offer, $request->validated()), 'location' => route('admin.service-requests.index')]);
    }
}

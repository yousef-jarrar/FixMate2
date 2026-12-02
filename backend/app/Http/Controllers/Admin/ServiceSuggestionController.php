<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ServiceSuggestionRequest;
use App\Http\Resources\Admin\ServiceRequestResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\VendorService;
use App\Services\Admin\ServiceSuggestions;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ServiceSuggestionController extends Controller
{
    public function index(ServiceSuggestionRequest $request, ServiceSuggestions $suggestions): JsonResponse
    {
        $data = $suggestions->pageData($request->validated());
        $offers = $data['requests'];
        $rows = $offers->getCollection()->map(fn (VendorService $offer) => ServiceRequestResource::make($offer)->resolve($request) + [
            'image_url' => $data['imageUrls'][$offer->id],
        ]);

        return AdminPageResponse::listing($offers, $rows);
    }

    public function decide(ServiceSuggestionRequest $request, VendorService $offer, ServiceSuggestions $suggestions): JsonResponse
    {
        return AdminPageResponse::json(['message' => $suggestions->decide($offer, $request->validated())]);
    }

    public function image(VendorService $offer, ServiceSuggestions $suggestions): StreamedResponse
    {
        return $suggestions->image($offer);
    }
}

<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Http\Resources\Vendor\CatalogServiceResource;
use App\Services\Vendor\VendorCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogServiceController extends Controller
{
    public function index(Request $request, VendorCatalog $catalog): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'include_unavailable' => ['sometimes', 'boolean'],
        ]);
        $services = $catalog->availableServices($request->user(), $filters['search'] ?? '', $request->boolean('include_unavailable'));

        return CatalogServiceResource::collection($services)->response()->header('Cache-Control', 'no-store, private');
    }
}

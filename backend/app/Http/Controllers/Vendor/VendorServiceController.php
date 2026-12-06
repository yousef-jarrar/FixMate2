<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Vendor\SuggestServiceRequest;
use App\Http\Requests\Vendor\VendorServiceRequest;
use App\Http\Resources\Vendor\VendorServiceResource;
use App\Models\VendorService;
use App\Services\SiteImages;
use App\Services\Vendor\VendorServices;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class VendorServiceController extends Controller
{
    public function index(Request $request, VendorServices $services): JsonResponse
    {
        $offers = $services->forVendor($request->user());

        return response()->json([
            'data' => VendorServiceResource::collection($offers->items())->resolve($request),
            'pagination' => [
                'current_page' => $offers->currentPage(),
                'last_page' => $offers->lastPage(),
                'per_page' => $offers->perPage(),
                'total' => $offers->total(),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function store(VendorServiceRequest $request, VendorServices $services): JsonResponse
    {
        $offer = $services->store($request->user(), $request->validated());

        return response()->json([
            'data' => VendorServiceResource::make($offer)->resolve($request),
        ], $offer->wasRecentlyCreated ? 201 : 200)->header('Cache-Control', 'no-store, private');
    }

    public function suggest(SuggestServiceRequest $request, VendorServices $services): JsonResponse
    {
        $offer = $services->suggest($request->user(), $request->validated());

        return response()->json(['data' => VendorServiceResource::make($offer)->resolve($request)], 201)
            ->header('Cache-Control', 'no-store, private');
    }

    public function image(Request $request, string $offer, SiteImages $images): HttpResponse
    {
        $record = VendorService::where('vendor_id', $request->user()->id)->findOrFail($offer);

        return $images->serveLocalOfferImage($record)->setPrivate();
    }

    public function resubmitSuggestion(SuggestServiceRequest $request, string $offer, VendorServices $services): JsonResponse
    {
        $updated = $services->resubmitSuggestion($request->user(), $offer, $request->validated());

        return response()->json(['data' => VendorServiceResource::make($updated)->resolve($request)])
            ->header('Cache-Control', 'no-store, private');
    }

    public function update(VendorServiceRequest $request, string $offer, VendorServices $services): JsonResponse
    {
        $updated = $services->update($request->user(), $offer, $request->validated());

        return response()->json([
            'data' => VendorServiceResource::make($updated)->resolve($request),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function destroy(Request $request, string $offer, VendorServices $services): Response
    {
        $services->archive($request->user(), $offer);

        return response()->noContent();
    }
}

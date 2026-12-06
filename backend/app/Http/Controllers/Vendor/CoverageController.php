<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Support\JordanAreas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class CoverageController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $profile = $request->user()->vendorProfile()->where('application_status', 'approved')->firstOrFail();

        return response()->json([
            'areas' => JordanAreas::names(),
            'profile' => $profile->only(['service_areas', 'base_latitude', 'base_longitude']),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function update(Request $request): Response
    {
        $data = $request->validate([
            'service_areas' => ['present', 'array', 'max:20'],
            'service_areas.*' => ['string', 'distinct', Rule::in(array_keys(JordanAreas::names()))],
            'base_latitude' => ['present', 'required_with:base_longitude', 'nullable', 'numeric', 'between:29,34'],
            'base_longitude' => ['present', 'required_with:base_latitude', 'nullable', 'numeric', 'between:34,40'],
        ]);
        $profile = $request->user()->vendorProfile()->where('application_status', 'approved')->firstOrFail();
        $profile->forceFill($data)->save();

        return response()->noContent();
    }
}

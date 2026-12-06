<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Services\Vendor\VendorDashboard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request, VendorDashboard $dashboard): JsonResponse
    {
        return response()->json(['data' => $dashboard->summary($request->user()->id)])
            ->header('Cache-Control', 'no-store, private');
    }
}

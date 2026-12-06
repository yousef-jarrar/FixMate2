<?php

namespace App\Http\Controllers;

use App\Services\DashboardComparison;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardComparisonController extends Controller
{
    public function __invoke(Request $request, DashboardComparison $comparison): JsonResponse
    {
        $filters = $request->validate(['days' => ['sometimes', 'integer', 'in:7,30,90']]);
        $vendorId = $request->user()->role === 'vendor' ? $request->user()->id : null;

        return response()->json($comparison->report((int) ($filters['days'] ?? 7), $vendorId))
            ->header('Cache-Control', 'no-store, private');
    }
}

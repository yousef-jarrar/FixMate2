<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\ShowTechnicianApplicationRequest;
use App\Http\Requests\Account\StoreTechnicianApplicationRequest;
use App\Models\VendorProfile;
use App\Services\SubmitTechnicianApplication;
use App\Support\TechnicianTrades;
use Illuminate\Http\JsonResponse;

class TechnicianApplicationController extends Controller
{
    public function show(ShowTechnicianApplicationRequest $request): JsonResponse
    {
        $application = $request->user()->vendorProfile()->first();

        return $this->status($application);
    }

    public function store(StoreTechnicianApplicationRequest $request, SubmitTechnicianApplication $submission): JsonResponse
    {
        return $this->status($submission->submit($request->user(), $request->validated()), 201);
    }

    private function status(?VendorProfile $application, int $status = 200): JsonResponse
    {
        return response()->json(['data' => $application ? [
            'work_type' => TechnicianTrades::label($application->work_type),
            'status' => $application->application_status,
            'applied_at' => $application->applied_at?->toDateString(),
        ] : null], $status)->header('Cache-Control', 'no-store, private');
    }
}

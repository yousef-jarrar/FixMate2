<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveTechnicianRequest;
use App\Http\Requests\Admin\TechnicianApplicationListRequest;
use App\Http\Resources\Admin\TechnicianApplicationResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\VendorProfile;
use App\Services\Admin\ReviewTechnicianApplication;
use App\Services\Admin\TechnicianApplicationList;
use App\Services\PrivateDocuments;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TechnicianApplicationController extends Controller
{
    public function index(TechnicianApplicationListRequest $request, TechnicianApplicationList $list): JsonResponse
    {
        $data = $list->pageData($request->validated());
        $applications = $data['applications'];

        return AdminPageResponse::listing($applications, TechnicianApplicationResource::collection($applications->getCollection())->resolve($request), [
            'work_types' => $data['workTypes']->map(fn (string $value) => ['value' => $value, 'label' => __($value, [], 'en')]),
        ]);
    }

    public function show(Request $request, VendorProfile $application, TechnicianApplicationList $list): JsonResponse
    {
        $application->load('user:id,first_name,last_name');

        return AdminPageResponse::json(['data' => TechnicianApplicationResource::make($application)->resolve($request) + [
            'bio' => $application->bio,
            'experience_years' => $application->experience_years,
            'nationality' => $application->nationality,
            'national_number' => $application->nationality === 'jordanian' ? $application->readableNationalNumber() : null,
            'permit_expiry_date' => $application->permit_expiry_date?->toDateString(),
            'permit_url' => $list->permitAvailable($application) ? route('api.admin.applications.permit', $application, absolute: false) : null,
        ]]);
    }

    public function approve(ApproveTechnicianRequest $request, int $id, ReviewTechnicianApplication $review): JsonResponse
    {
        return $this->completed($review->decide($id, true, $request->boolean('permit_reviewed')));
    }

    public function reject(int $id, ReviewTechnicianApplication $review): JsonResponse
    {
        return $this->completed($review->decide($id, false));
    }

    public function permit(VendorProfile $application, PrivateDocuments $permits): StreamedResponse
    {
        return $permits->download($application->work_permit_path, 'vendor-permits');
    }

    private function completed(string $message): JsonResponse
    {
        return AdminPageResponse::json(['message' => $message]);
    }
}

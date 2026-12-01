<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveTechnicianRequest;
use App\Http\Requests\Admin\TechnicianApplicationListRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\VendorProfile;
use App\Services\Admin\ReviewTechnicianApplication;
use App\Services\Admin\TechnicianApplicationList;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class TechnicianApplicationController extends Controller
{
    public function index(TechnicianApplicationListRequest $request, TechnicianApplicationList $list): JsonResponse
    {
        $data = $list->pageData($request->validated());
        $applications = $data['applications'];

        return AdminPageResponse::page('pages.admin.applications.index', $data, [
            'data' => $applications->getCollection()->map(fn (VendorProfile $application) => Arr::only(
                $application->getAttributes(), ['id', 'application_status', 'created_at', 'updated_at'],
            )),
            'pagination' => AdminPageResponse::pagination($applications),
        ]);
    }

    public function approve(ApproveTechnicianRequest $request, int $id, ReviewTechnicianApplication $review): JsonResponse
    {
        return $this->completed($review->decide($id, true, $request->boolean('permit_reviewed')));
    }

    public function reject(int $id, ReviewTechnicianApplication $review): JsonResponse
    {
        return $this->completed($review->decide($id, false));
    }

    private function completed(string $message): JsonResponse
    {
        return AdminPageResponse::json(['message' => $message, 'location' => route('admin.admin-applications')]);
    }
}

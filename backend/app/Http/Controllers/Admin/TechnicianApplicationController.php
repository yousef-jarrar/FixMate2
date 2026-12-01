<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveTechnicianRequest;
use App\Http\Requests\Admin\TechnicianApplicationListRequest;
use App\Models\VendorProfile;
use App\Services\Admin\ReviewTechnicianApplication;
use App\Services\Admin\TechnicianApplicationList;
use App\Services\PrivateDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TechnicianApplicationController extends Controller
{
    public function index(TechnicianApplicationListRequest $request, TechnicianApplicationList $list): Response
    {
        return response()->view('pages.admin.applications.index', $list->pageData($request->validated()))->header('Cache-Control', 'no-store');
    }

    public function approve(ApproveTechnicianRequest $request, int $id, ReviewTechnicianApplication $review): RedirectResponse
    {
        return $this->completed($review->decide($id, true, $request->boolean('permit_reviewed')));
    }

    public function reject(int $id, ReviewTechnicianApplication $review): RedirectResponse
    {
        return $this->completed($review->decide($id, false));
    }

    public function permit(VendorProfile $application, PrivateDocuments $permit): StreamedResponse
    {
        return $permit->download($application->work_permit_path, 'vendor-permits');
    }

    private function completed(string $message): RedirectResponse
    {
        return redirect()->route('admin.admin-applications')->with('success', $message);
    }
}

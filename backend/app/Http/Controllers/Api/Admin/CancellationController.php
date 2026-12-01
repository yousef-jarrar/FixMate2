<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\CancellationHistory;
use Illuminate\Http\JsonResponse;

class CancellationController extends Controller
{
    public function index(CancellationHistory $history): JsonResponse
    {
        return AdminPageResponse::records('pages.admin.bookings.cancellations', $history->pageData(), 'cancellations', 'admin.cancellations.index');
    }

    public function destroy(string $id, CancellationHistory $history): JsonResponse
    {
        return AdminPageResponse::json(['message' => $history->archive($id), 'location' => route('admin.cancellations.index')]);
    }
}

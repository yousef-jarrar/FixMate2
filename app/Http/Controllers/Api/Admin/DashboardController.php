<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\DashboardOverview;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class DashboardController extends Controller
{
    public function index(DashboardOverview $overview): JsonResponse
    {
        $data = $overview->pageData();

        return AdminPageResponse::page('pages.admin.dashboard.index', $data, Arr::only($data, ['stats', 'bookingChart', 'statusChart']));
    }

    public function activity(DashboardOverview $overview, string $type): JsonResponse
    {
        $entries = $overview->activity($type);

        return AdminPageResponse::page('pages.admin.dashboard.partials.activity-items', compact('entries', 'type'), ['next' => $entries->nextPageUrl()]);
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\DashboardActivityResource;
use App\Http\Resources\Admin\TechnicianApplicationResource;
use App\Http\Resources\Admin\UserResource;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\DashboardOverview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class DashboardController extends Controller
{
    public function overview(Request $request, DashboardOverview $overview): JsonResponse
    {
        $data = $overview->pageData();
        $activity = collect($data['activity'])->map(fn (array $feed) => [
            'data' => DashboardActivityResource::collection($feed['entries'])->resolve($request),
            'has_more' => $feed['hasMore'],
        ]);

        return AdminPageResponse::json(Arr::only($data, ['stats', 'bookingChart', 'pendingServiceRequests', 'statusChart', 'recentActivity']) + [
            'activity' => $activity,
            'recent_users' => UserResource::collection($data['latestUsers'])->resolve($request),
            'recent_applications' => TechnicianApplicationResource::collection($data['latestVendorApplications'])->resolve($request),
        ]);
    }

    public function activity(Request $request, DashboardOverview $overview, string $type): JsonResponse
    {
        $entries = $overview->activity($type);

        return AdminPageResponse::json([
            'data' => DashboardActivityResource::collection($entries->items())->resolve($request),
            'next_page' => $entries->hasMorePages() ? $entries->currentPage() + 1 : null,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\CancellationResource;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\CancellationHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CancellationController extends Controller
{
    public function index(Request $request, CancellationHistory $history): JsonResponse
    {
        $data = $history->pageData();
        $records = $data['cancellations'];

        return AdminPageResponse::listing($records, CancellationResource::collection($records->getCollection())->resolve($request));
    }

    public function destroy(string $id, CancellationHistory $history): JsonResponse
    {
        return AdminPageResponse::json(['message' => $history->archive($id)]);
    }
}

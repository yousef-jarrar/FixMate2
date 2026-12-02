<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewVisibilityRequest;
use App\Http\Resources\Admin\ReviewResource;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\ReviewModeration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request, ReviewModeration $moderation): JsonResponse
    {
        $data = $moderation->pageData();
        $records = $data['reviews'];

        return AdminPageResponse::listing($records, ReviewResource::collection($records->getCollection())->resolve($request));
    }

    public function update(ReviewVisibilityRequest $request, string $id, ReviewModeration $moderation): JsonResponse
    {
        return AdminPageResponse::json(['message' => $moderation->setVisibility($id, $request->boolean('is_active'))]);
    }

    public function destroy(string $id, ReviewModeration $moderation): JsonResponse
    {
        return AdminPageResponse::json(['message' => $moderation->delete($id)]);
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewVisibilityRequest;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\ReviewModeration;
use Illuminate\Http\JsonResponse;

class ReviewController extends Controller
{
    public function index(ReviewModeration $moderation): JsonResponse
    {
        return AdminPageResponse::records('pages.admin.reviews.index', $moderation->pageData(), 'reviews', 'admin.reviews.index');
    }

    public function update(ReviewVisibilityRequest $request, string $id, ReviewModeration $moderation): JsonResponse
    {
        return AdminPageResponse::json(['message' => $moderation->setVisibility($id, $request->boolean('is_active')), 'location' => url()->previous(route('admin.reviews.index'))]);
    }

    public function destroy(string $id, ReviewModeration $moderation): JsonResponse
    {
        return AdminPageResponse::json(['message' => $moderation->delete($id), 'location' => url()->previous(route('admin.reviews.index'))]);
    }
}

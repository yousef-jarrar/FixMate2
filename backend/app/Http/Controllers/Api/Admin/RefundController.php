<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RefundReviewRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\RefundRequest;
use App\Services\Admin\RefundReview;
use Illuminate\Http\JsonResponse;

class RefundController extends Controller
{
    public function index(RefundReviewRequest $request, RefundReview $review): JsonResponse
    {
        $data = $review->pageData($request->validated());

        return AdminPageResponse::records('pages.admin.refunds.index', $data, 'refunds', 'admin.refunds.index', ['stats' => $data['stats']]);
    }

    public function decide(RefundReviewRequest $request, RefundRequest $refund, RefundReview $review): JsonResponse
    {
        return AdminPageResponse::json(['message' => $review->decide($refund, $request->validated()), 'location' => route('admin.refunds.index')]);
    }
}

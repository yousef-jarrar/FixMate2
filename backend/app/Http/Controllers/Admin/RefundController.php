<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RefundReviewRequest;
use App\Http\Resources\Admin\RefundResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\RefundRequest;
use App\Services\Admin\RefundReview;
use App\Services\PrivateDocuments;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class RefundController extends Controller
{
    public function index(RefundReviewRequest $request, RefundReview $review): JsonResponse
    {
        $data = $review->pageData($request->validated());

        $refunds = $data['refunds'];
        $rows = $refunds->getCollection()->map(fn (RefundRequest $refund) => RefundResource::make($refund)->resolve($request) + [
            'evidence_url' => $data['availableEvidence'][$refund->id] ? route('api.admin.refunds.evidence', $refund, absolute: false) : null,
            'settlement' => $refund->status === 'pending' ? $review->settlementPreview($refund) : null,
        ]);

        return AdminPageResponse::listing($refunds, $rows, ['stats' => $data['stats']]);
    }

    public function decide(RefundReviewRequest $request, RefundRequest $refund, RefundReview $review): JsonResponse
    {
        return AdminPageResponse::json(['message' => $review->decide($refund, $request->validated())]);
    }

    public function evidence(RefundRequest $refund, PrivateDocuments $documents): StreamedResponse
    {
        return $documents->download($refund->evidence_path, 'booking-evidence');
    }
}

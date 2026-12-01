<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RefundReviewRequest;
use App\Models\RefundRequest;
use App\Services\Admin\RefundReview;
use App\Services\PrivateDocuments;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class RefundController extends Controller
{
    public function index(RefundReviewRequest $request, RefundReview $review): View
    {
        return view('pages.admin.refunds.index', $review->pageData($request->validated()));
    }

    public function decide(RefundReviewRequest $request, RefundRequest $refund, RefundReview $review): RedirectResponse
    {
        return redirect()->route('admin.refunds.index')->with('status', $review->decide($refund, $request->validated()));
    }

    public function evidence(RefundRequest $refund, PrivateDocuments $documents): StreamedResponse
    {
        return $documents->download($refund->evidence_path, 'booking-evidence');
    }
}

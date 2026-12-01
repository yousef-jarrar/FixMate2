<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PaymentListRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\Payment;
use App\Services\Admin\PaymentPages;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class PaymentController extends Controller
{
    public function index(PaymentListRequest $request, PaymentPages $pages): JsonResponse
    {
        $data = $pages->pageData($request->validated());

        return AdminPageResponse::records('pages.admin.payments.index', $data, 'payments', 'admin.payments.index', Arr::only($data, ['paidTotal', 'paidCount', 'pendingCount', 'refundedTotal']));
    }

    public function show(Payment $payment, PaymentPages $pages): JsonResponse
    {
        return AdminPageResponse::page('pages.admin.payments.show', $pages->detailData($payment), ['data' => AdminPageResponse::record($payment)]);
    }
}

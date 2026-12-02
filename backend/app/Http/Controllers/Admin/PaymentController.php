<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PaymentListRequest;
use App\Http\Resources\Admin\PaymentDetailResource;
use App\Http\Resources\Admin\PaymentResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\Payment;
use App\Services\Admin\PaymentPages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class PaymentController extends Controller
{
    public function index(PaymentListRequest $request, PaymentPages $pages): JsonResponse
    {
        $data = $pages->pageData($request->validated());

        $payments = $data['payments'];

        return AdminPageResponse::listing($payments, PaymentResource::collection($payments->getCollection())->resolve($request), Arr::only($data, ['paidTotal', 'paidCount', 'pendingCount', 'refundedTotal']));
    }

    public function show(Request $request, Payment $payment, PaymentPages $pages): JsonResponse
    {
        $data = $pages->detailData($payment);

        return AdminPageResponse::json(['data' => PaymentDetailResource::make($payment)->resolve($request) + [
            'remaining_amount' => $data['remainingAmount'],
        ]]);
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PaymentListRequest;
use App\Models\Payment;
use App\Services\Admin\PaymentPages;
use Illuminate\View\View;

class PaymentController extends Controller
{
    public function index(PaymentListRequest $request, PaymentPages $pages): View
    {
        return view('pages.admin.payments.index', $pages->pageData($request->validated()));
    }

    public function show(Payment $payment, PaymentPages $pages): View
    {
        return view('pages.admin.payments.show', $pages->detailData($payment));
    }
}

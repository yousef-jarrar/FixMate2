<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\CardCheckoutRequest;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Http\JsonResponse;

class CardCheckoutController extends Controller
{
    public function store(CardCheckoutRequest $request, string $booking, BookingLifecycle $lifecycle): JsonResponse
    {
        $customer = $request->user();
        $amount = (float) $request->validated('amount');

        if ($request->validated('phase') === 'balance') {
            $lifecycle->payBalance($customer, $booking, $amount);
        } else {
            $lifecycle->payDeposit($customer, $booking, $amount);
        }

        return response()->json(['status' => 'paid'])
            ->header('Cache-Control', 'no-store, private');
    }
}

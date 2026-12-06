<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CardCheckoutController extends Controller
{
    public function store(Request $request, string $booking, BookingLifecycle $lifecycle): JsonResponse
    {
        $cardNumber = $request->input('card_number');
        if (is_string($cardNumber)) {
            $request->merge(['card_number' => preg_replace('/\s+/', '', $cardNumber)]);
        }
        $data = $request->validate([
            'phase' => ['required', 'in:deposit,balance'],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2'],
            'card_name' => ['required', 'string', 'max:100'],
            'card_number' => ['required', 'string', 'in:4242424242424242'],
        ]);

        if ($data['phase'] === 'balance') {
            $lifecycle->payBalance($request->user(), $booking, (float) $data['amount']);
        } else {
            $lifecycle->payDeposit($request->user(), $booking, (float) $data['amount']);
        }

        return response()->json(['status' => 'paid'])
            ->header('Cache-Control', 'no-store, private');
    }
}

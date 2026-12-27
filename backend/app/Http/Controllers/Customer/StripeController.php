<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Services\Customer\StripeCheckout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Stripe\Exception\SignatureVerificationException;
use Stripe\WebhookSignature;

class StripeController extends Controller
{
    public function prepare(Request $request, string $booking, StripeCheckout $checkout): JsonResponse
    {
        $data = $request->validate([
            'phase' => 'required|in:deposit,balance',
            'amount' => 'required|numeric|gt:0|decimal:0,2',
        ]);

        return response()->json($checkout->prepare($request->user(), $booking, $data['phase'], $data['amount']))
            ->header('Cache-Control', 'private, no-store');
    }

    public function confirm(Request $request, string $booking, StripeCheckout $checkout): JsonResponse
    {
        $data = $request->validate(['intent' => ['required', 'string', 'regex:/^pi_[a-zA-Z0-9]+$/']]);

        return response()->json(['status' => $checkout->confirm($data['intent'], $request->user(), $booking)]);
    }

    public function webhook(Request $request, StripeCheckout $checkout): JsonResponse
    {
        $secret = config('services.stripe.webhook_secret');
        abort_unless($secret, 503);
        try {
            WebhookSignature::verifyHeader($request->getContent(), $request->header('Stripe-Signature', ''), $secret, 300);
        } catch (SignatureVerificationException) {
            abort(400);
        }

        $event = $request->json()->all();
        if (($event['livemode'] ?? true) === false && in_array($event['type'] ?? '', [
            'payment_intent.amount_capturable_updated', 'payment_intent.succeeded',
        ], true)) {
            $checkout->confirm($event['data']['object']['id']);
        }

        return response()->json(['received' => true]);
    }
}

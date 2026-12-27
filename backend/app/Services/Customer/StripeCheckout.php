<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Stripe\PaymentIntent;
use Stripe\StripeClient;

class StripeCheckout
{
    public function __construct(private StripeClient $stripe, private BookingLifecycle $lifecycle) {}

    // Test account supports USD. Local amounts and commission snapshots stay in hundredths of JOD.
    private function usdCents(int $hundredths): int
    {
        return intdiv($hundredths * 1000 + 354, 709);
    }

    private function due(Booking $booking, string $phase): int
    {
        if ($phase === 'deposit') {
            $amount = $booking->isAwaitingDeposit() && ! $booking->payment ? $booking->depositDue(true) : 0;
        } else {
            $amount = $booking->canPayBalance() && in_array($booking->payment->payment_method, ['simulated', 'stripe_test'], true)
                ? $booking->remainingAmount() : 0;
        }

        return (int) round((float) $amount * 100);
    }

    public function prepare(User $customer, string $id, string $phase, float $quote): array
    {
        // Reserve a stable reference before calling Stripe, including across network retries.
        $row = DB::transaction(function () use ($customer, $id, $phase, $quote) {
            $booking = Booking::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            $due = $this->due($booking, $phase);
            abort_unless($due > 0 && $due === (int) round($quote * 100), 409);
            $query = DB::table('card_checkouts')->where('booking_id', $id)->where('phase', $phase)
                ->whereIn('status', ['stripe_pending', 'stripe_paid']);
            $row = $query->lockForUpdate()->first();
            if ($row && $row->amount_minor === $due) {
                return $row;
            }
            if ($row) {
                $query->update(['status' => 'superseded', 'updated_at' => now()]);
            }
            $key = DB::table('card_checkouts')->insertGetId([
                'booking_id' => $id, 'phase' => $phase, 'amount_minor' => $due,
                'reference' => (string) Str::uuid(), 'status' => 'stripe_pending',
                'checkout_expires_at' => $phase === 'deposit' ? $booking->payment_deadline : now()->addDay(),
                'created_at' => now(), 'updated_at' => now(),
            ]);

            return DB::table('card_checkouts')->find($key);
        }, 3);

        $intent = $row->intent_id ? $this->stripe->paymentIntents->retrieve($row->intent_id) :
            $this->stripe->paymentIntents->create([
                'amount' => $this->usdCents($row->amount_minor),
                'currency' => 'usd',
                'payment_method_types' => ['card'],
                'capture_method' => 'manual',
                'metadata' => ['reference' => $row->reference, 'booking' => $id, 'phase' => $phase],
            ], ['idempotency_key' => $row->reference]);

        if (! $row->intent_id) {
            DB::table('card_checkouts')->where('id', $row->id)->whereNull('intent_id')
                ->update(['intent_id' => $intent->id, 'updated_at' => now()]);
        }
        if ($intent->status === 'canceled') {
            DB::table('card_checkouts')->where('id', $row->id)->where('status', 'stripe_pending')
                ->update(['status' => 'canceled', 'updated_at' => now()]);
            abort(409);
        }

        return [
            'client_secret' => $intent->client_secret, 'intent' => $intent->id,
            'usd_cents' => $intent->amount, 'status' => $intent->status,
        ];
    }

    public function confirm(string $intentId, ?User $customer = null, ?string $bookingId = null): string
    {
        $row = DB::table('card_checkouts')->where('intent_id', $intentId)->first();
        if (! $row && ! $customer) {
            return 'ignored';
        }
        abort_unless($row && (! $customer || (string) $row->booking_id === $bookingId), 404);
        $status = DB::transaction(function () use ($row, $customer, $intentId) {
            $booking = Booking::whereKey($row->booking_id)->when($customer, fn ($q) => $q->where('customer_id', $customer->id))
                ->lockForUpdate()->firstOrFail();
            $checkout = DB::table('card_checkouts')->where('id', $row->id);
            $current = $checkout->lockForUpdate()->first();
            if ($current->status === 'stripe_paid') {
                return 'paid';
            }

            $intent = $this->stripe->paymentIntents->retrieve($intentId);
            $this->verify($intent, $current);
            $due = $this->due($booking, $current->phase);
            if ($current->status !== 'stripe_pending' || ! $due || $due !== $current->amount_minor) {
                if ($intent->status === 'requires_capture') {
                    $this->stripe->paymentIntents->cancel($intentId);
                } elseif ($intent->status === 'succeeded' && $current->status !== 'reversed') {
                    $this->stripe->refunds->create(['payment_intent' => $intentId], ['idempotency_key' => 'reverse-'.$current->reference]);
                }
                $checkout->update(['status' => 'reversed', 'updated_at' => now()]);

                return 'invalid';
            }
            if ($intent->status === 'requires_capture') {
                abort_unless($intent->amount_capturable === $intent->amount, 409);
                $intent = $this->stripe->paymentIntents->capture($intentId, [], ['idempotency_key' => 'capture-'.$current->reference]);
                $this->verify($intent, $current);
            }
            if ($intent->status !== 'succeeded') {
                return 'pending';
            }
            abort_unless($intent->amount_received === $intent->amount, 409);
            $owner = $booking->customer;
            if ($current->phase === 'deposit') {
                $this->lifecycle->payDeposit($owner, (string) $booking->id, $due / 100, 'stripe_test');
            } else {
                $this->lifecycle->payBalance($owner, (string) $booking->id, $due / 100);
            }
            $checkout->update(['status' => 'stripe_paid', 'updated_at' => now()]);

            return 'paid';
        }, 3);

        abort_if($customer && $status !== 'paid', 409);

        return $status;
    }

    private function verify(PaymentIntent $intent, object $row): void
    {
        abort_unless($intent->livemode === false && $intent->id === $row->intent_id
            && $intent->currency === 'usd' && $intent->amount === $this->usdCents($row->amount_minor)
            && $intent->metadata->reference === $row->reference && $intent->metadata->phase === $row->phase
            && $intent->metadata->booking === (string) $row->booking_id, 409);
    }
}

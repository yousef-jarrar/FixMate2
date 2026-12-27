<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\Review;
use App\Models\User;
use App\Services\Admin\AdminRequestNotifications;
use Illuminate\Support\Facades\DB;

class BookingLifecycle
{
    public const COMPLETION_PAYOUT = 'Completed service after FixMate commission';

    public function __construct(private AdminRequestNotifications $adminNotifications) {}

    public function payDeposit(User $customer, string $id, float $quotedDeposit, string $method = 'simulated'): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);
        DB::transaction(function () use ($customer, $id, $quotedDeposit, $method) {
            $booking = Booking::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            if (in_array($booking->status, ['paid', 'confirmed'], true) && $booking->payment?->payment_method === 'simulated') {
                return;
            }
            abort_unless($booking->isAwaitingDeposit(), 409, 'This booking is not awaiting payment.');
            $amount = $booking->depositDue(lockPolicy: true);
            abort_if($amount === null, 409, 'The admin has not set the deposit percentage yet.');
            abort_if(round($quotedDeposit * 100) !== round((float) $amount * 100),
                409, 'The deposit amount changed. Review the new amount and try again.');
            abort_if($booking->payment()->exists(), 409, 'A payment record already exists.');

            $booking->payment()->create([
                'amount' => $amount,
                'payment_method' => $method,
                'status' => 'paid',
                'paid_at' => now(),
            ]);
            $booking->forceFill(['status' => 'confirmed', 'deposit_amount' => $amount])->save();
            $this->notify($booking->vendorService->vendor_id, $booking, 'Demo deposit paid');
            $this->notify($booking->customer_id, $booking, 'Demo deposit paid');
        }, 3);
    }

    public function cancel(User $actor, string $id): void
    {
        DB::transaction(function () use ($actor, $id) {
            $byCustomer = $actor->role === 'customer';
            $booking = $this->ownedBooking($actor, $id);
            abort_unless($booking->canCancel($byCustomer), 409, 'This booking cannot be cancelled.');

            $payment = $this->demoPayment($booking);
            $paid = $payment?->status === 'paid' ? $this->cents($payment->amount) : 0;
            $late = $byCustomer && ! $booking->customerKeepsRefundOnCancellation();
            $retained = $late ? $paid : 0;
            $refund = $paid - $retained;

            $booking->forceFill([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'cancelled_by' => $actor->id,
                'cancellation_penalty' => $retained / 100,
                'cancellation_refund_amount' => $refund / 100,
                'cancellation_platform_share' => 0,
            ])->save();

            if ($refund > 0) {
                $payment->update(['status' => 'refunded']);
            }
            if ($retained > 0) {
                $booking->walletTransactions()->create([
                    'vendor_id' => $booking->vendorService->vendor_id,
                    'transaction_type' => 'refund_share',
                    'amount' => $retained / 100,
                    'description' => 'Deposit retained after late customer cancellation',
                ]);
            }
            $this->notify($byCustomer ? $booking->vendorService->vendor_id : $booking->customer_id, $booking,
                $byCustomer ? 'Booking cancelled' : 'Technician cancelled the booking');
        }, 3);
    }

    public function complete(User $actor, string $id): void
    {
        DB::transaction(function () use ($actor, $id) {
            $booking = $this->ownedBooking($actor, $id);
            $vendor = $actor->role === 'vendor';
            $own = $vendor ? 'vendor_completed_at' : 'customer_completed_at';
            $other = $vendor ? 'customer_completed_at' : 'vendor_completed_at';
            if ($booking->{$own} !== null) {
                return;
            }
            abort_unless($booking->canConfirmCompletion($vendor), 409, 'Completion is available after the deposit is paid.');
            $booking->{$own} = now();
            $bothConfirmed = $booking->{$other} !== null;
            $booking->status = 'in_progress';
            $booking->save();

            if ($bothConfirmed) {
                if ($booking->isFullyPaid()) {
                    if (in_array($booking->payment->payment_method, ['simulated', 'stripe_test'], true)) {
                        $this->settle($booking, $booking->payment, 0);
                    }
                    $this->finish($booking);
                } else {
                    $this->notify($booking->customer_id, $booking, 'Visit confirmed. Remaining balance is due.');
                    $this->notify($booking->vendorService->vendor_id, $booking, 'Visit confirmed. Remaining balance is due.');
                }

                return;
            }
            $this->notify($vendor ? $booking->customer_id : $booking->vendorService->vendor_id, $booking,
                $vendor ? 'Technician marked the visit complete' : 'Customer marked the visit complete');
        }, 3);
    }

    public function payBalance(User $customer, string $id, float $quotedBalance): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);
        DB::transaction(function () use ($customer, $id, $quotedBalance) {
            $booking = Booking::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            $booking->setRelation('payment', $booking->payment()->lockForUpdate()->first());
            abort_unless($booking->canPayBalance() && in_array($booking->payment->payment_method, ['simulated', 'stripe_test'], true), 409,
                'Both parties must confirm completion before the remaining balance can be paid.');
            $amount = $booking->remainingAmount();
            abort_if(round($amount * 100) !== round($quotedBalance * 100), 409, 'The payment amount changed. Review the new amount.');
            $this->settle($booking, $booking->payment, $amount);
            $this->finish($booking);
        }, 3);
    }

    public function requestRefund(User $customer, string $id, string $reason): void
    {
        DB::transaction(function () use ($customer, $id, $reason) {
            $booking = Booking::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            $booking->setRelation('payment', $booking->payment()->lockForUpdate()->first());
            abort_unless($booking->canRequestRefund() && ! $booking->refundRequest()->exists()
                && ! $booking->walletTransactions()->whereIn('transaction_type', ['payout', 'refund_share', 'credit'])->exists(),
                409, 'This booking is no longer eligible for a refund request.');

            $refund = $booking->refundRequest()->create([
                'customer_id' => $customer->id,
                'reason' => $reason,
                'status' => 'pending',
            ]);
            $booking->update(['status' => 'objection_pending']);
            $this->adminNotifications->send('refund', $refund->id,
                'New refund request awaiting review', $booking->service_name, $booking->id);
        }, 3);
    }

    public function review(User $customer, string $id, array $details): void
    {
        DB::transaction(function () use ($customer, $id, $details) {
            $booking = Booking::where('customer_id', $customer->id)->lockForUpdate()->findOrFail($id);
            abort_unless($booking->participantStatus() === 'completed' && $booking->completed_at, 409, 'Only completed visits can be reviewed.');

            $hasReview = Review::where('booking_id', $booking->id)->where('reviewer_id', $customer->id)->exists();
            abort_if($hasReview, 409, 'This visit already has a review.');

            Review::forceCreate($details + [
                'booking_id' => $booking->id,
                'reviewer_id' => $customer->id,
                'reviewed_user_id' => $booking->vendorService->vendor_id,
                'is_active' => true,
            ]);
        }, 3);
    }

    private function finish(Booking $booking): void
    {
        $booking->forceFill([
            'status' => 'completed',
            'completed_at' => now(),
            'objection_deadline' => now()->addHours(24),
        ])->save();
        $this->notify($booking->customer_id, $booking, 'Task completed and paid in full');
        $this->notify($booking->vendorService->vendor_id, $booking, 'Task completed and paid in full');
    }

    private function settle(Booking $booking, Payment $payment, float $amount): void
    {
        $total = $this->cents($booking->original_price);
        $commission = array_sum($booking->commissionParts());
        $payment->update([
            'balance_paid_amount' => round((float) $payment->balance_paid_amount + $amount, 2),
            'balance_paid_at' => $amount > 0 ? now() : $payment->balance_paid_at,
        ]);
        $booking->walletTransactions()->create([
            'vendor_id' => $booking->vendorService->vendor_id,
            'transaction_type' => 'payout',
            'amount' => ($total - $commission) / 100,
            'description' => self::COMPLETION_PAYOUT,
        ]);
    }

    private function ownedBooking(User $actor, string $id): Booking
    {
        $query = $actor->role === 'customer' ? Booking::where('customer_id', $actor->id) : Booking::forVendor($actor->id);

        return $query->lockForUpdate()->findOrFail($id);
    }

    private function demoPayment(Booking $booking): ?Payment
    {
        $payment = $booking->payment()->lockForUpdate()->first();
        abort_if($payment && ! in_array($payment->payment_method, ['simulated', 'stripe_test'], true) && $payment->status === 'paid', 409, 'Contact support for settlement of this payment.');

        return $payment;
    }

    private function cents(string $amount): int
    {
        return (int) round((float) $amount * 100);
    }

    private function notify(int $userId, Booking $booking, string $title): void
    {
        Notification::create(['user_id' => $userId, 'booking_id' => $booking->id, 'type' => 'booking', 'title' => $title, 'message' => 'Booking #'.$booking->id.' · '.$booking->service_name]);
    }
}

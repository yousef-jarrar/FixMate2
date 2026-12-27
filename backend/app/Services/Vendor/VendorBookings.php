<?php

namespace App\Services\Vendor;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\User;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class VendorBookings
{
    public function listing(int $vendorId, array $filters): Builder
    {
        $query = Booking::forVendor($vendorId);
        $search = trim($filters['q'] ?? '');
        $view = $filters['view'] ?? null;

        if ($view !== null) {
            $now = now(Booking::SCHEDULE_TIMEZONE);
            $day = $now->toDateString();
            $past = $view === 'past';
            $query->where(fn (Builder $schedule) => $schedule->where('booking_date', $past ? '<' : '>', $day)
                ->orWhere(fn (Builder $today) => $today->where('booking_date', $day)
                    ->where('end_time', $past ? '<=' : '>', $now->toTimeString())));
        }

        if ($search !== '') {
            $labels = new LocalizedSearch($search);
            $query->where(function (Builder $matches) use ($labels, $search) {
                $labels->where($matches, 'service_name')
                    ->orWhereHas('customer', fn (Builder $customer) => $customer->whereRaw(
                        "CONCAT(first_name, ' ', last_name) LIKE ?", ['%'.$search.'%'],
                    ))
                    ->when(ctype_digit($search), fn (Builder $numbers) => $numbers->orWhere('id', $search));
            });
        }
        if (isset($filters['status'])) {
            $this->filterStatus($query, $filters['status']);
        }
        if (isset($filters['from'])) {
            $query->where('booking_date', '>=', $filters['from']);
        }
        if (isset($filters['to'])) {
            $query->where('booking_date', '<=', $filters['to']);
        }

        return $query;
    }

    private function filterStatus(Builder $query, string $status): void
    {
        $cutoff = now()->subMinutes(Booking::RESPONSE_MINUTES);
        $awaitingPayment = ['approved', 'awaiting_payment'];
        $bothConfirmed = fn (Builder $booking) => $booking->whereNotNull(['customer_completed_at', 'vendor_completed_at']);
        $fullPayment = fn (Builder $payment) => $payment->where('status', 'paid')
            ->whereRaw('payments.amount + COALESCE(payments.balance_paid_amount, 0) >= bookings.original_price');

        // Match the effective states returned by Booking::participantStatus() before pagination.
        match ($status) {
            'pending' => $query->where('status', $status)->where(fn (Builder $active) => $active
                ->whereNull('created_at')->orWhere('created_at', '>', $cutoff)),
            'awaiting_payment' => $query->whereIn('status', $awaitingPayment)->where(fn (Builder $active) => $active
                ->whereNull('payment_deadline')->orWhere('payment_deadline', '>', now())),
            'expired' => $query->where(fn (Builder $expired) => $expired->where('status', 'expired')
                ->orWhere(fn (Builder $pending) => $pending->where('status', 'pending')->where('created_at', '<=', $cutoff))
                ->orWhere(fn (Builder $unpaid) => $unpaid->whereIn('status', $awaitingPayment)->where('payment_deadline', '<=', now()))),
            'completed' => $query->where('status', $status)->whereHas('payment', $fullPayment),
            'awaiting_balance' => $query->where(fn (Builder $balance) => $balance->where('status', 'completed')
                ->orWhere(fn (Builder $visit) => $bothConfirmed($visit->where('status', 'in_progress'))))
                ->whereDoesntHave('payment', $fullPayment),
            'in_progress' => $query->where('status', $status)->where(fn (Builder $visit) => $visit
                ->whereNull('customer_completed_at')->orWhereNull('vendor_completed_at')->orWhereHas('payment', $fullPayment)),
            default => $query->where('status', $status),
        };
    }

    public function decide(User $vendor, string $id, string $status): void
    {
        DB::transaction(function () use ($vendor, $id, $status) {
            $bookings = Booking::forVendor($vendor->id);
            $request = (clone $bookings)->findOrFail($id, ['id', 'customer_id']);
            $participants = [$vendor->id, $request->customer_id];
            $owner = User::whereKey($participants)->orderBy('id')->lockForUpdate()->get()->find($vendor->id);
            abort_unless($owner?->role === 'vendor' && $owner->status === 'active', 403);

            $booking = $bookings->lockForUpdate()->findOrFail($id);
            abort_unless($booking->status === 'pending', 409, 'This booking has already been reviewed.');
            abort_if($booking->created_at?->lte(now()->subMinutes(Booking::RESPONSE_MINUTES)), 409, 'This request has expired.');

            $booking->status = $status;
            if ($status === 'approved') {
                $this->checkSchedule($booking, $participants);
                $booking->approved_at = now();
                $deposit = $booking->deposit_amount ?? BookingSetting::depositForPrice($booking->original_price, lock: true);
                abort_if($deposit === null, 409, 'The admin must set the deposit percentage before this booking can be approved.');
                $booking->deposit_amount = $deposit;
                $visit = $booking->booking_date->copy()->shiftTimezone(Booking::SCHEDULE_TIMEZONE)
                    ->setTimeFromTimeString($booking->start_time)->utc();
                $booking->payment_deadline = now()->addMinutes(Booking::PAYMENT_MINUTES)->min($visit);
            }
            $booking->save();

            Notification::create([
                'user_id' => $booking->customer_id,
                'booking_id' => $booking->id,
                'title' => $status === 'approved' ? 'Booking approved' : 'Booking declined',
                'message' => $booking->service_name,
                'type' => 'booking',
            ]);
        }, 3);
    }

    private function checkSchedule(Booking $booking, array $participants): void
    {
        $start = $booking->booking_date->copy()->shiftTimezone(Booking::SCHEDULE_TIMEZONE)
            ->setTimeFromTimeString($booking->start_time);
        abort_unless($start->isFuture(), 409, 'The booking time has already passed.');

        $conflict = Booking::blockingSlot()
            ->whereKeyNot($booking->id)
            ->where('status', '!=', 'pending')
            ->where('booking_date', $booking->booking_date->toDateString())
            ->where('start_time', '<', $booking->end_time)
            ->where('end_time', '>', $booking->start_time)
            ->forParticipants($participants)
            ->lockForUpdate()
            ->exists();

        abort_if($conflict, 409, 'This booking overlaps another reserved visit.');
    }
}

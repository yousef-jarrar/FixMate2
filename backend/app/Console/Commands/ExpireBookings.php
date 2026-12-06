<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\Notification;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ExpireBookings extends Command
{
    protected $signature = 'bookings:expire';

    protected $description = 'Expire unanswered and unpaid bookings';

    public function handle(): int
    {
        $cutoff = now()->subMinutes(Booking::RESPONSE_MINUTES);
        $expired = Booking::where(fn (Builder $states) => $states
            ->where(fn (Builder $query) => $query->where('status', 'pending')->where('created_at', '<=', $cutoff))
            ->orWhere(fn (Builder $query) => $query->whereIn('status', ['approved', 'awaiting_payment'])->where('payment_deadline', '<=', now())));

        $expired->lazyById(100)->each(function (Booking $candidate) use ($expired) {
            DB::transaction(function () use ($candidate, $expired) {
                $booking = (clone $expired)->whereKey($candidate->id)->lockForUpdate()->first();
                if (! $booking) {
                    return;
                }
                $unanswered = $booking->status === 'pending';
                $booking->update(['status' => 'expired']);
                Notification::create([
                    'user_id' => $booking->customer_id,
                    'type' => 'booking',
                    'title' => 'Booking #'.$booking->id.' expired',
                    'message' => $unanswered ? 'The technician did not respond within 15 minutes. Please choose another technician.'
                        : 'The deposit payment window ended. You can request another appointment.',
                ]);
            }, 3);
        });

        return self::SUCCESS;
    }
}

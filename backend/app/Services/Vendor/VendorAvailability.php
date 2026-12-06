<?php

namespace App\Services\Vendor;

use App\Models\Booking;
use App\Models\RecurringAvailability;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VendorAvailability
{
    public function save(User $vendor, array $data, ?string $id = null): void
    {
        DB::transaction(function () use ($vendor, $data, $id) {
            $windows = $this->lockVendorWindows($vendor);
            $window = $id ? (clone $windows)->lockForUpdate()->findOrFail($id) : new RecurringAvailability;
            abort_if($window->exists && $this->hasUpcomingBookings($window), 409, 'This window has upcoming bookings.');

            $overlaps = $windows->where('day_of_week', $data['day_of_week'])
                ->where('is_active', true)
                ->where('start_time', '<', $data['end_time'])
                ->where('end_time', '>', $data['start_time'])
                ->when($id, fn (Builder $query) => $query->whereKeyNot($id))
                ->exists();

            if ($overlaps) {
                throw ValidationException::withMessages(['start_time' => 'This window overlaps another available time.']);
            }

            $window->forceFill(['vendor_id' => $vendor->id, 'is_active' => true] + $data)->save();
        }, 3);
    }

    public function archive(User $vendor, string $id): void
    {
        DB::transaction(function () use ($vendor, $id) {
            $window = $this->lockVendorWindows($vendor)->lockForUpdate()->findOrFail($id);
            if (! $window->is_active) {
                return;
            }
            abort_if($this->hasUpcomingBookings($window), 409, 'This window has upcoming bookings.');
            $window->is_active = false;
            $window->save();
        }, 3);
    }

    private function lockVendorWindows(User $vendor): Builder
    {
        $owner = User::lockForUpdate()->findOrFail($vendor->id);
        abort_unless($owner->role === 'vendor' && $owner->status === 'active', 403);

        return RecurringAvailability::where('vendor_id', $owner->id);
    }

    private function hasUpcomingBookings(RecurringAvailability $window): bool
    {
        $now = now(Booking::SCHEDULE_TIMEZONE);

        return Booking::where('availability_id', $window->id)->blockingSlot()
            ->where(fn (Builder $bookings) => $bookings->where('booking_date', '>', $now->toDateString())
                ->orWhere(fn (Builder $today) => $today->where('booking_date', $now->toDateString())
                    ->where('end_time', '>', $now->toTimeString())))
            ->exists();
    }
}

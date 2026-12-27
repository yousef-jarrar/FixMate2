<?php

namespace App\Services\Customer;

use App\Models\Booking;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\VendorService;
use Carbon\CarbonImmutable;
use Generator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class CustomerSchedule
{
    public const DAYS_AHEAD = 30;

    public const RAPID_WINDOW_HOURS = 1;

    private const SCHEDULED_NOTICE_HOURS = 3;

    private const START_INTERVAL_MINUTES = 15;

    public function slots(?User $customer, VendorService $offer, string $date, bool $lock = false, bool $rapid = false): array
    {
        $day = CarbonImmutable::parse($date, Booking::SCHEDULE_TIMEZONE);
        $now = CarbonImmutable::now(Booking::SCHEDULE_TIMEZONE);
        $windows = RecurringAvailability::where('vendor_id', $offer->vendor_id)
            ->where('day_of_week', $day->dayOfWeek)
            ->where('is_active', true)
            ->orderBy('start_time')
            ->get();
        $busy = $this->busy($customer, $offer)
            ->where('booking_date', $date)
            ->when($lock, fn (Builder $query) => $query->lockForUpdate())
            ->get(['start_time', 'end_time']);

        return iterator_to_array($this->available($day, $now, $windows, $busy, $offer->durationMinutes(), $rapid), false);
    }

    public function nextSlot(?User $customer, VendorService $offer): ?array
    {
        foreach ($this->dailySlots($customer, $offer) as $slot) {
            return $slot;
        }

        return null;
    }

    public function availableDates(User $customer, VendorService $offer): array
    {
        return array_column(iterator_to_array($this->dailySlots($customer, $offer), false), 'date');
    }

    public function markToday(Collection $offers, ?User $customer = null): void
    {
        if ($offers->isEmpty()) {
            return;
        }

        $now = CarbonImmutable::now(Booking::SCHEDULE_TIMEZONE);
        $vendors = $offers->pluck('vendor_id')->unique();
        $windows = RecurringAvailability::whereIn('vendor_id', $vendors)->where('is_active', true)
            ->where('day_of_week', $now->dayOfWeek)->get()->groupBy('vendor_id');
        $viewer = $customer?->role === 'customer' ? $customer->id : null;
        $ids = $vendors->merge($viewer ? [$viewer] : [])->all();
        $busy = Booking::blockingSlot()->forParticipants($ids)->where('booking_date', $now->toDateString())
            ->with('vendorService:id,vendor_id')->get(['customer_id', 'vendor_service_id', 'start_time', 'end_time']);

        foreach ($offers as $offer) {
            $participants = [$offer->vendor_id, $viewer];
            $conflicts = $busy->filter(fn ($booking) => in_array($booking->customer_id, $participants)
                || in_array($booking->vendorService->vendor_id, $participants));
            $offer->available_today = $this->available($now->startOfDay(), $now,
                $windows->get($offer->vendor_id, []), $conflicts, $offer->durationMinutes())->valid();
        }
    }

    private function dailySlots(?User $customer, VendorService $offer): Generator
    {
        $now = CarbonImmutable::now(Booking::SCHEDULE_TIMEZONE);
        $end = $now->addDays(self::DAYS_AHEAD);
        $windows = RecurringAvailability::where('vendor_id', $offer->vendor_id)->where('is_active', true)
            ->orderBy('start_time')->get()->groupBy('day_of_week');
        if ($windows->isEmpty()) {
            return;
        }
        $busy = $this->busy($customer, $offer)->whereBetween('booking_date', [$now->toDateString(), $end->toDateString()])
            ->get(['booking_date', 'start_time', 'end_time'])->groupBy(fn (Booking $booking) => $booking->booking_date->toDateString());

        for ($day = $now->startOfDay(); $day->lte($end); $day = $day->addDay()) {
            $date = $day->toDateString();
            foreach ($this->available($day, $now, $windows->get($day->dayOfWeek, []), $busy->get($date, collect()), $offer->durationMinutes()) as $slot) {
                yield $slot + ['date' => $date];
                break;
            }
        }
    }

    public function onDemandSlot(User $customer, VendorService $offer, CarbonImmutable $deadline): ?array
    {
        $start = CarbonImmutable::now(Booking::SCHEDULE_TIMEZONE)->addMinutes(Booking::PAYMENT_MINUTES)->ceilMinute();
        if ($start->gt($deadline)) {
            return null;
        }

        $busyByDate = $this->busy($customer, $offer)
            ->whereBetween('booking_date', [$start->toDateString(), $deadline->setTimezone(Booking::SCHEDULE_TIMEZONE)->toDateString()])
            ->lockForUpdate()
            ->get(['booking_date', 'start_time', 'end_time'])
            ->groupBy(fn (Booking $booking) => $booking->booking_date->toDateString());

        for (; $start->lte($deadline); $start = $start->addMinute()) {
            $end = $start->addMinutes($offer->durationMinutes());
            $date = $start->toDateString();
            $from = $start->toTimeString();
            $to = $end->toTimeString();
            if (! $start->isSameDay($end) || $busyByDate->get($date, collect())
                ->contains(fn (Booking $booking) => $booking->start_time < $to && $booking->end_time > $from)) {
                continue;
            }

            return ['availability_id' => null, 'date' => $date, 'start_time' => $from, 'end_time' => $to];
        }

        return null;
    }

    private function busy(?User $customer, VendorService $offer): Builder
    {
        return Booking::blockingSlot()->forParticipants($customer ? [$customer->id, $offer->vendor_id] : [$offer->vendor_id]);
    }

    private function available(CarbonImmutable $day, CarbonImmutable $now, iterable $windows, Collection $busy, int $duration, bool $rapid = false): Generator
    {
        $cutoff = $now->addHours($rapid ? self::RAPID_WINDOW_HOURS : self::SCHEDULED_NOTICE_HOURS);

        foreach ($windows as $window) {
            $last = $day->setTimeFromTimeString($window->end_time);
            $start = $day->setTimeFromTimeString($window->start_time);

            for (; $start->addMinutes($duration)->lte($last); $start = $start->addMinutes(self::START_INTERVAL_MINUTES)) {
                $from = $start->toTimeString();
                $to = $start->addMinutes($duration)->toTimeString();
                $outsideWindow = $rapid ? $start->lte($now) || $start->gt($cutoff) : $start->lt($cutoff);
                if ($outsideWindow || $busy->contains(fn (Booking $booking) => $booking->start_time < $to && $booking->end_time > $from)) {
                    continue;
                }

                yield ['availability_id' => $window->id, 'start_time' => $from, 'end_time' => $to];
            }
        }

    }
}

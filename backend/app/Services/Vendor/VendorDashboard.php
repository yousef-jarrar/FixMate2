<?php

namespace App\Services\Vendor;

use App\Models\Booking;
use App\Models\RapidRequest;
use App\Models\RecurringAvailability;
use App\Models\VendorService;
use App\Support\JordanAreas;
use Illuminate\Database\Eloquent\Builder;

class VendorDashboard
{
    public function summary(int $vendorId): array
    {
        $bookings = Booking::forVendor($vendorId);
        $statuses = (clone $bookings)->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')->orderBy('status')->pluck('total', 'status');
        $upcoming = $this->upcomingVisits(clone $bookings);
        $nextVisit = (clone $upcoming)->orderBy('booking_date')->orderBy('start_time')->orderBy('id')
            ->first(['id', 'service_name', 'booking_date', 'start_time', 'end_time', 'visit_area', 'status', 'payment_deadline']);

        return [
            'active_offers' => VendorService::where('vendor_id', $vendorId)->where('status', 'active')->count(),
            'pending_bookings' => (int) ($statuses['pending'] ?? 0),
            'upcoming_bookings' => $upcoming->count(),
            'open_quick_requests' => RapidRequest::offeredTo($vendorId)->open()->count(),
            'next_visit' => $nextVisit ? [
                ...$nextVisit->only(['id', 'start_time', 'end_time']),
                'service_name' => __($nextVisit->service_name),
                'booking_date' => $nextVisit->booking_date->toDateString(),
                'visit_area' => $nextVisit->visit_area ? JordanAreas::labels([$nextVisit->visit_area])[0] : null,
                'status' => $nextVisit->isAwaitingDeposit() ? 'awaiting_payment' : $nextVisit->currentStatus(),
            ] : null,
            'availability_windows' => RecurringAvailability::where('vendor_id', $vendorId)->where('is_active', true)->count(),
            'booking_chart' => $this->bookingChart($bookings),
            'status_chart' => ['labels' => $statuses->keys()->all(), 'values' => $statuses->values()->map(fn ($total) => (int) $total)->all()],
        ];
    }

    private function upcomingVisits(Builder $bookings): Builder
    {
        $now = now(Booking::SCHEDULE_TIMEZONE);
        $date = $now->toDateString();

        return $bookings->blockingSlot()->whereIn('status', ['approved', 'awaiting_payment', 'confirmed', 'paid'])
            ->where(fn (Builder $visits) => $visits->where('booking_date', '>', $date)
                ->orWhere(fn (Builder $today) => $today->where('booking_date', $date)->where('start_time', '>=', $now->toTimeString())));
    }

    private function bookingChart(Builder $bookings): array
    {
        $start = today()->toImmutable()->subDays(6);
        $totals = $bookings->where('created_at', '>=', $start)->where('created_at', '<', $start->addDays(7))
            ->selectRaw('DATE(created_at) AS day, COUNT(*) AS total')->groupBy('day')->pluck('total', 'day');

        $chart = ['labels' => [], 'values' => []];
        foreach (range(0, 6) as $offset) {
            $day = $start->addDays($offset);
            $chart['labels'][] = $day->format('m/d');
            $chart['values'][] = (int) ($totals[$day->toDateString()] ?? 0);
        }

        return $chart;
    }
}

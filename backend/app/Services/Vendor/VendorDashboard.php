<?php

namespace App\Services\Vendor;

use App\Models\Booking;
use App\Models\RecurringAvailability;
use App\Models\VendorService;
use Illuminate\Database\Eloquent\Builder;

class VendorDashboard
{
    public function summary(int $vendorId): array
    {
        $bookings = Booking::forVendor($vendorId);
        $statuses = (clone $bookings)->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')->orderBy('status')->pluck('total', 'status');

        return [
            'active_offers' => VendorService::where('vendor_id', $vendorId)->where('status', 'active')->count(),
            'pending_bookings' => (int) ($statuses['pending'] ?? 0),
            'upcoming_bookings' => (clone $bookings)->blockingSlot()->where('status', '!=', 'pending')
                ->where('booking_date', '>=', today(Booking::SCHEDULE_TIMEZONE)->toDateString())->count(),
            'availability_windows' => RecurringAvailability::where('vendor_id', $vendorId)->where('is_active', true)->count(),
            'booking_chart' => $this->bookingChart($bookings),
            'status_chart' => ['labels' => $statuses->keys()->all(), 'values' => $statuses->values()->map(fn ($total) => (int) $total)->all()],
        ];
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

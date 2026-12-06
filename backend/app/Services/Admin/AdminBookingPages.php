<?php

namespace App\Services\Admin;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;

class AdminBookingPages
{
    public const STATUSES = [
        'pending',
        'approved',
        'awaiting_payment',
        'paid',
        'in_progress',
        'completed',
        'cancelled',
        'refunded',
        'objection_pending',
        'confirmed',
        'rejected',
        'expired',
        'closed',
    ];

    public function listData(array $filters): array
    {
        $showArchived = ! empty($filters['archived']);
        $showFullHistory = ! empty($filters['full']);
        $query = $this->filteredBookings($filters, $showArchived);

        $perPage = 15;
        if (! $showArchived && ! $showFullHistory) {
            $recentIds = (clone $query)
                ->latest('id')
                ->limit(2 * $perPage)
                ->pluck('id');

            $query->whereIn('bookings.id', $recentIds);
        }

        $bookings = $query->latest('id')->paginate($perPage)->withQueryString();

        return [
            'bookings' => $bookings,
            'statuses' => self::STATUSES,
            'activeCount' => Booking::count(),
            'archivedCount' => Booking::onlyTrashed()->count(),
            'depositPercentage' => $showArchived ? null : BookingSetting::depositPercentage(),
        ];
    }

    private function filteredBookings(array $filters, bool $showArchived): Builder
    {
        $search = trim($filters['q'] ?? '');
        $query = Booking::with(['customer', 'vendorService.vendor', 'payment']);

        if ($showArchived) {
            $query->onlyTrashed();
        }

        if ($search !== '') {
            $pattern = '%'.$search.'%';
            $labels = new LocalizedSearch($search);
            $matchesName = fn (Builder $person) => $person
                ->where('first_name', 'like', $pattern)
                ->orWhere('last_name', 'like', $pattern);

            $query->where(function (Builder $bookings) use ($search, $labels, $matchesName) {
                $labels->where($bookings, 'service_name')
                    ->orWhereHas('customer', $matchesName)
                    ->orWhereHas('vendorService.vendor', $matchesName);

                if (ctype_digit($search)) {
                    $bookings->orWhere('id', $search);
                }
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['from'])) {
            $query->where('booking_date', '>=', $filters['from']);
        }

        if (! empty($filters['to'])) {
            $query->where('booking_date', '<=', $filters['to']);
        }

        return $query;
    }

    public function loadDetails(Booking $booking): void
    {
        $booking->load(['customer', 'vendorService.vendor', 'payment', 'refundRequest', 'cancelledByUser',
            'walletTransactions' => fn ($entries) => $entries->servicePayouts()]);
        if ($booking->cancellation_refund_amount !== null) {
            $booking->loadSum(['walletTransactions as cancellation_vendor_amount' => fn ($entries) => $entries->whereIn('transaction_type', ['penalty', 'refund_share'])], 'amount');
        }
    }
}

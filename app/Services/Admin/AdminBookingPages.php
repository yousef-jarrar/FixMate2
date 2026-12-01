<?php

namespace App\Services\Admin;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Support\LocalizedSearch;
use Illuminate\Database\Eloquent\Builder;

class AdminBookingPages
{
    public const STATUSES = [
        'pending' => 'بانتظار رد المزوّد',
        'approved' => 'مقبول',
        'awaiting_payment' => 'بانتظار الدفع',
        'paid' => 'مدفوع',
        'in_progress' => 'قيد التنفيذ',
        'completed' => 'مكتمل',
        'cancelled' => 'ملغى',
        'refunded' => 'مسترد',
        'objection_pending' => 'اعتراض قيد المراجعة',
        'confirmed' => 'مؤكد',
        'rejected' => 'مرفوض',
        'expired' => 'منتهي المهلة',
        'closed' => 'مغلق',
    ];

    private const STATUS_COLORS = [
        'pending' => 'yellow',
        'awaiting_payment' => 'yellow',
        'objection_pending' => 'yellow',
        'approved' => 'green',
        'paid' => 'green',
        'in_progress' => 'green',
        'completed' => 'green',
        'confirmed' => 'green',
        'cancelled' => 'red',
        'rejected' => 'red',
        'expired' => 'red',
        'refunded' => '',
        'closed' => '',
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
            'filters' => $filters,
            'showArchived' => $showArchived,
            'showFullHistory' => $showFullHistory,
            'statuses' => self::STATUSES,
            'statusColors' => self::STATUS_COLORS,
            'activeCount' => Booking::count(),
            'archivedCount' => Booking::onlyTrashed()->count(),
            'depositPercentage' => $showArchived ? null : BookingSetting::find(BookingSetting::BOOKING_POLICY_ID)?->deposit_percentage,
        ];
    }

    private function filteredBookings(array $filters, bool $showArchived): Builder
    {
        $search = trim($filters['q'] ?? '');
        $query = Booking::with(['customer', 'vendorService.vendor']);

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

    public function detailData(Booking $booking): array
    {
        $booking->load(['customer', 'vendorService.vendor', 'payment', 'refundRequest', 'cancelledByUser']);
        if ($booking->cancellation_refund_amount !== null) {
            $booking->loadSum(['walletTransactions as cancellation_vendor_amount' => fn ($entries) => $entries->whereIn('transaction_type', ['penalty', 'refund_share'])], 'amount');
        }

        $paymentStatuses = [
            'pending' => 'بانتظار الدفع',
            'paid' => 'مدفوعة',
            'failed' => 'فاشلة',
            'refunded' => 'مستردة',
        ];

        $refundStatuses = [
            'pending' => 'قيد المراجعة',
            'accepted' => 'مقبول',
            'rejected' => 'مرفوض',
        ];

        return [
            'booking' => $booking,
            'statusLabel' => self::STATUSES[$booking->status] ?? $booking->status,
            'statusColor' => self::STATUS_COLORS[$booking->status] ?? '',
            'paymentStatusLabel' => $paymentStatuses[$booking->payment?->status] ?? $booking->payment?->status,
            'refundStatusLabel' => $refundStatuses[$booking->refundRequest?->status] ?? $booking->refundRequest?->status,
        ];
    }
}

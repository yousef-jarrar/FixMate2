<?php

namespace App\Services\Admin;

use App\Models\Payment;
use App\Support\LocalizedSearch;
use Illuminate\Support\Facades\DB;

class PaymentPages
{
    private const STATUSES = [
        'pending' => 'بانتظار الدفع',
        'paid' => 'مدفوعة',
        'failed' => 'فاشلة',
        'refunded' => 'مستردة',
    ];

    private const STATUS_COLORS = [
        'pending' => 'yellow',
        'paid' => 'green',
        'failed' => 'red',
        'refunded' => '',
    ];

    private const METHODS = [
        'card' => 'بطاقة',
        'cash' => 'نقداً',
        'simulated' => 'تجريبي',
    ];

    private const TRANSACTION_TYPES = [
        'credit' => 'إضافة لمحفظة المزوّد',
        'payout' => 'سحب للمزوّد',
        'penalty' => 'غرامة',
        'refund_share' => 'حصة استرداد',
        'adjustment' => 'تسوية',
    ];

    public function pageData(array $filters): array
    {
        $search = trim($filters['q'] ?? '');

        $query = Payment::with(['booking.customer', 'booking.vendorService.vendor']);

        if ($search !== '') {
            $labels = new LocalizedSearch($search);
            $query->where(function ($payments) use ($search, $labels) {
                $payments->whereHas('booking', function ($booking) use ($search, $labels) {
                    $labels->where($booking, 'service_name')
                        ->orWhereHas('customer', function ($customer) use ($search) {
                            $customer->where('first_name', 'like', '%'.$search.'%')
                                ->orWhere('last_name', 'like', '%'.$search.'%');
                        });
                });

                if (ctype_digit($search)) {
                    $payments->orWhere('id', $search)->orWhere('booking_id', $search);
                }
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['method'])) {
            $query->where('payment_method', $filters['method']);
        }

        if (! empty($filters['from'])) {
            $query->whereDate('paid_at', '>=', $filters['from']);
        }

        if (! empty($filters['to'])) {
            $query->whereDate('paid_at', '<=', $filters['to']);
        }

        $payments = $query->latest('id')->paginate(15)->appends($filters);

        return [
            'payments' => $payments,
            'filters' => $filters,
            'statuses' => self::STATUSES,
            'statusColors' => self::STATUS_COLORS,
            'methods' => self::METHODS,
            'paidTotal' => Payment::where('status', 'paid')->sum('amount'),
            'paidCount' => Payment::where('status', 'paid')->count(),
            'pendingCount' => Payment::where('status', 'pending')->count(),
            'refundedTotal' => Payment::where('payments.status', 'refunded')
                ->leftJoin('refund_requests', 'refund_requests.booking_id', '=', 'payments.booking_id')
                ->sum(DB::raw('COALESCE(refund_requests.refund_amount, payments.amount)')),
        ];
    }

    public function detailData(Payment $payment): array
    {
        $payment->load([
            'booking.customer',
            'booking.vendorService.vendor',
            'booking.refundRequest',
            'booking.walletTransactions',
        ]);

        $booking = $payment->booking;
        $remainingAmount = $booking ? max((float) $booking->original_price - (float) $payment->amount, 0) : null;

        return [
            'payment' => $payment,
            'booking' => $booking,
            'remainingAmount' => $remainingAmount,
            'statusLabel' => self::STATUSES[$payment->status] ?? $payment->status,
            'statusColor' => self::STATUS_COLORS[$payment->status] ?? '',
            'methodLabel' => self::METHODS[$payment->payment_method] ?? '—',
            'transactionTypes' => self::TRANSACTION_TYPES,
        ];
    }
}

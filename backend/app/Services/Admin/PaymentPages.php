<?php

namespace App\Services\Admin;

use App\Models\Payment;
use App\Support\LocalizedSearch;
use Illuminate\Support\Facades\DB;

class PaymentPages
{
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
            'paidTotal' => Payment::where('status', 'paid')->sum(DB::raw('amount + COALESCE(balance_paid_amount, 0)')),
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
        $remainingAmount = $booking?->outstandingAmount();
        $booking?->walletTransactions->each(fn ($entry) => $entry->setRelation('booking', $booking));

        return [
            'remainingAmount' => $remainingAmount,
        ];
    }
}

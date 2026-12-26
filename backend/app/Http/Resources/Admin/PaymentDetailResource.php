<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;

class PaymentDetailResource extends PaymentResource
{
    public function toArray(Request $request): array
    {
        $booking = $this->booking;

        return parent::toArray($request) + [
            'balance_paid_amount' => $this->balance_paid_amount,
            'balance_paid_at' => $this->balance_paid_at?->format('Y-m-d H:i'),
            'original_price' => $booking?->original_price,
            'booking_date' => $booking?->booking_date?->toDateString(),
            'booking_time' => $booking ? substr($booking->start_time ?? '', 0, 5) : null,
            'technician_name' => $this->name($booking?->vendorService?->vendor),
            'refund_status' => $booking?->refundRequest?->status,
            'has_refund' => $booking?->refundRequest !== null,
            'transactions' => WalletTransactionResource::collection($booking?->walletTransactions ?? collect())->resolve($request),
        ];
    }
}

<?php

namespace App\Services\Admin;

use App\Models\Booking;
use App\Models\WalletTransaction;
use App\Models\BookingSetting;

class WalletHistory
{
    public function pageData(): array
    {
        $payouts = WalletTransaction::servicePayouts();
        $gross = Booking::withTrashed()->whereIn('id', (clone $payouts)->select('booking_id'))->sum('original_price');
        $vendor = $payouts->sum('amount');

        return [
            'transactions' => WalletTransaction::with(['vendor', 'booking'])->latest('id')->paginate(15),
            'demo_earnings' => [
                'gross' => $gross,
                'vendor' => $vendor,
                'platform' => round($gross - $vendor, 2),
                'commission_percent' => BookingSetting::rates()['service_commission'],
            ],
        ];
    }
}

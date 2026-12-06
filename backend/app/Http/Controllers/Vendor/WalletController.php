<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\WalletTransaction;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $wallet = WalletTransaction::where('vendor_id', $request->user()->id);
        $netEarnings = (clone $wallet)->servicePayouts()->sum('amount');
        $entries = $wallet->with('booking:id,service_name,original_price')->latest('id')->paginate(15)
            ->through(function (WalletTransaction $entry) {
                $servicePayment = $entry->transaction_type === 'payout' && $entry->description === BookingLifecycle::COMPLETION_PAYOUT;
                $earnings = $entry->serviceEarnings($entry->booking);

                return $entry->only(['id', 'booking_id', 'transaction_type', 'amount', 'description']) + [
                    'service_name' => $entry->booking?->service_name,
                    'recorded_on' => $entry->created_at?->toDateString(),
                    'service_total' => $earnings['service_total'] ?? null,
                    'platform_commission' => $earnings['platform_commission'] ?? null,
                    'is_service_payout' => $servicePayment,
                ];
            });

        return response()->json($entries->toArray() + ['net_service_earnings' => $netEarnings])
            ->header('Cache-Control', 'no-store, private');
    }
}

<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\WalletTransaction;
use App\Services\Customer\BookingLifecycle;
use App\Support\ActivityDateRange;
use App\Support\LocalizedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $wallet = WalletTransaction::where('vendor_id', $request->user()->id);
        $netEarnings = (clone $wallet)->servicePayouts()->sum('amount');
        $filters = $request->validate(['search' => ['nullable', 'string', 'max:100'], ...ActivityDateRange::rules($request)]);
        $term = trim($filters['search'] ?? '');
        if ($term !== '') {
            $search = new LocalizedSearch($term, ['ar', 'en']);
            $bookingId = LocalizedSearch::bookingId($term);
            $wallet->where(fn ($query) => $query
                ->whereHas('booking', fn ($booking) => $search->where($booking, 'service_name'))
                ->orWhere(fn ($description) => $search->where($description, 'description'))
                ->when($bookingId !== null, fn ($matches) => $matches->orWhere('booking_id', $bookingId)));
        }
        ActivityDateRange::apply($wallet, $filters);
        $entries = $wallet->with('booking:id,service_name,original_price,rapid_fee,service_commission,rapid_commission')->latest('id')->paginate(15)
            ->through(function (WalletTransaction $entry) {
                $servicePayment = $entry->transaction_type === 'payout' && $entry->description === BookingLifecycle::COMPLETION_PAYOUT;
                $earnings = $entry->serviceEarnings($entry->booking);

                return $entry->only(['id', 'booking_id', 'transaction_type', 'amount', 'description']) + [
                    'service_name' => $entry->booking?->service_name,
                    'recorded_on' => $entry->created_at?->toImmutable()->setTimezone(Booking::SCHEDULE_TIMEZONE)->toDateString(),
                    'service_total' => $earnings['service_total'] ?? null,
                    'rapid_fee' => $earnings['rapid_fee'] ?? null,
                    'fee_commission' => $earnings['fee_commission'] ?? null,
                    'service_commission' => $earnings['service_commission'] ?? null,
                    'platform_commission' => $earnings['platform_commission'] ?? null,
                    'is_service_payout' => $servicePayment,
                ];
            });

        return response()->json($entries->toArray() + ['net_service_earnings' => $netEarnings])
            ->header('Cache-Control', 'no-store, private');
    }
}

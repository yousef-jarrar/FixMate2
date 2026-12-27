<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\RapidRequest;
use App\Services\Customer\RapidDispatch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

class DispatchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate(['view' => ['sometimes', 'in:all,open,history']]);
        $view = $filter['view'] ?? 'open';
        $vendor = $request->user()->id;
        $matched = RapidRequest::offeredTo($vendor);
        $open = (clone $matched)->open();
        $requests = ($view !== 'open' ? $matched->where(function (Builder $query) use ($vendor, $view) {
            $query->where(fn (Builder $pending) => $pending->whereNull('booking_id')
                ->when($view === 'history', fn (Builder $expired) => $expired->where('expires_at', '<=', now())))
                ->orWhereHas('booking', fn (Builder $booking) => $booking->forVendor($vendor));
        }) : (clone $open))->with(['service:id,name', 'customer:id,email'])
            ->orderByRaw('CASE WHEN booking_id IS NULL AND expires_at > ? THEN 0 ELSE 1 END', [now()])
            ->latest('id')->paginate(12, ['id', 'service_id', 'customer_id', 'booking_id', 'area', 'max_price', 'expires_at', 'rapid_fee', 'target_offer_id', 'declined_at', 'cancelled_at'])
            ->through(fn (RapidRequest $entry) => $entry->only(['id', 'service', 'booking_id', 'area', 'max_price', 'expires_at', 'rapid_fee']) + [
                'targeted' => $entry->target_offer_id !== null,
                'status' => match (true) {
                    $entry->booking_id !== null => 'accepted',
                    $entry->cancelled_at !== null => 'cancelled',
                    $entry->declined_at !== null => 'declined',
                    $entry->expires_at->isFuture() => 'open',
                    default => 'expired',
                },
                'example' => app()->environment('local', 'testing')
                    && Str::endsWith($entry->customer?->email ?? '', ['@dispatch-demo.fixmate.example', '@market-demo.fixmate.example']),
            ]);

        return response()->json($requests->toArray() + ['open_count' => $view === 'open' ? $requests->total() : $open->count()])
            ->header('Cache-Control', 'no-store, private');
    }

    public function decline(Request $request, string $rapid, RapidDispatch $dispatch): Response
    {
        $dispatch->decline($request->user(), $rapid);

        return response()->noContent();
    }

    public function accept(Request $request, string $rapid, RapidDispatch $dispatch): JsonResponse
    {
        $booking = $dispatch->accept($request->user(), $rapid);

        return response()->json(['booking_id' => $booking->id]);
    }
}

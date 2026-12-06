<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Review;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class BookingActionController extends Controller
{
    public function cancel(Request $request, string $booking, BookingLifecycle $lifecycle): Response
    {
        $lifecycle->cancel($request->user(), $booking);

        return response()->noContent();
    }

    public function complete(Request $request, string $booking, BookingLifecycle $lifecycle): Response
    {
        $lifecycle->complete($request->user(), $booking);

        return response()->noContent();
    }

    public function review(Request $request, string $booking): Response
    {
        $data = $request->validate(['rating' => ['required', 'integer', 'between:1,5'], 'comment' => ['nullable', 'string', 'max:1000']]);
        DB::transaction(function () use ($request, $booking, $data) {
            $current = Booking::where('customer_id', $request->user()->id)->lockForUpdate()->findOrFail($booking);
            abort_unless($current->participantStatus() === 'completed' && $current->completed_at, 409, 'Only completed visits can be reviewed.');
            $reviewer = $request->user()->id;
            abort_if(Review::where('booking_id', $current->id)->where('reviewer_id', $reviewer)->exists(), 409, 'This visit already has a review.');
            Review::forceCreate($data + [
                'booking_id' => $current->id,
                'reviewer_id' => $reviewer,
                'reviewed_user_id' => $current->vendorService->vendor_id,
                'is_active' => true,
            ]);
        }, 3);

        return response()->noContent(201);
    }
}

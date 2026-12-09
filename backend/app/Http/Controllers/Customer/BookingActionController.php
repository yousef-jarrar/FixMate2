<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreBookingReviewRequest;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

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

    public function requestRefund(Request $request, string $booking, BookingLifecycle $lifecycle): Response
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:1000']]);
        $lifecycle->requestRefund($request->user(), $booking, $data['reason']);

        return response()->noContent(201);
    }

    public function review(StoreBookingReviewRequest $request, string $booking, BookingLifecycle $lifecycle): Response
    {
        $lifecycle->review($request->user(), $booking, $request->validated());

        return response()->noContent(201);
    }
}

<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Vendor\BookingListRequest;
use App\Models\Booking;
use App\Services\Vendor\VendorBookings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class BookingController extends Controller
{
    public function index(BookingListRequest $request, VendorBookings $workspace): JsonResponse
    {
        $vendorId = $request->user()->id;
        $filters = $request->validated();
        $direction = ($filters['view'] ?? null) === 'current' ? 'asc' : 'desc';
        $bookings = $workspace->listing($vendorId, $filters)
            ->with(['customer:id,first_name,last_name,phone', 'payment', 'walletTransactions' => fn ($entries) => $entries->servicePayouts()
                ->where('vendor_id', $vendorId)])
            ->orderBy('booking_date', $direction)->orderBy('start_time', $direction)->latest('id')->paginate(12)
            ->through(function (Booking $booking) {
                $status = $booking->participantStatus();

                return $booking->only(['id', 'original_price', 'start_time', 'end_time', 'visit_area', 'visit_notes']) + [
                    'replacement_summary' => $booking->replacement_summary,
                    'service_name' => __($booking->service_name),
                    'status' => $status,
                    'payment_status' => $booking->listedPaymentStatus(),
                    'balance_due' => $status === 'awaiting_balance' ? number_format($booking->remainingAmount(), 2, '.', '') : null,
                    'earnings' => $booking->walletTransactions->first()?->serviceEarnings($booking),
                    'can_cancel' => $booking->canCancel(byCustomer: false),
                    'booking_date' => $booking->booking_date->toDateString(),
                    'customer_name' => trim($booking->customer->first_name.' '.$booking->customer->last_name),
                    'can_message' => $booking->canMessageParticipant(),
                    'contact_phone' => $booking->canShareParticipantPhone() ? $booking->customer->phone : null,
                    'marked_complete' => $booking->vendor_completed_at !== null,
                    'can_complete' => $booking->canConfirmCompletion(true),
                    'location' => in_array($status, ['paid', 'confirmed', 'in_progress'], true) ? $booking->visitLocation() : null,
                ];
            });

        return response()->json($bookings)->header('Cache-Control', 'no-store, private');
    }

    public function update(Request $request, string $booking, VendorBookings $bookings): Response
    {
        $data = $request->validate(['status' => ['required', 'in:approved,rejected']]);
        $bookings->decide($request->user(), $booking, $data['status']);

        return response()->noContent();
    }
}

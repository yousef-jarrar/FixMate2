<?php

namespace App\Http\Resources\Admin;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookingListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var Booking $booking */
        $booking = $this->resource;
        $customer = $booking->customer;
        $technician = $booking->vendorService?->vendor;
        $paymentStatus = $booking->listedPaymentStatus();

        return [
            'id' => $booking->id,
            'service_name' => __($booking->service_name),
            'customer_name' => trim($customer?->first_name.' '.$customer?->last_name),
            'technician_name' => trim($technician?->first_name.' '.$technician?->last_name),
            'booking_date' => $booking->booking_date?->format('Y-m-d'),
            'start_time' => substr($booking->start_time ?? '', 0, 5),
            'end_time' => substr($booking->end_time ?? '', 0, 5),
            'original_price' => $booking->original_price,
            'status' => $booking->status,
            'payment_status' => $paymentStatus,
            'balance_due' => $paymentStatus === 'awaiting_balance' ? $booking->remainingAmount() : null,
        ];
    }
}

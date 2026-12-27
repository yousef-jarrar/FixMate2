<?php

namespace App\Http\Resources\Customer;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $technician = $this->vendorService->vendor;
        $actions = self::actions($this->resource);

        return $this->only(['id', 'start_time', 'end_time', 'original_price', 'visit_area', 'rapid_fee']) + [
            'service_name' => __($this->service_name),
            'booking_date' => $this->booking_date->toDateString(),
            'technician' => trim($technician->first_name.' '.$technician->last_name),
            'can_message' => $this->canMessageParticipant(),
            'contact_phone' => $this->canShareParticipantPhone() ? $technician->phone : null,
            'balance_due' => $this->remainingAmount(),
            'balance_paid_amount' => $this->payment?->balance_paid_amount,
            'balance_paid_at' => $this->payment?->balance_paid_at?->toIso8601String(),
            'paid_deposit_amount' => $this->payment?->amount,
            'deposit_paid_at' => $this->payment?->paid_at?->toIso8601String(),
            'customer_completed' => $this->customer_completed_at !== null,
            'technician_completed' => $this->vendor_completed_at !== null,
            'can_confirm' => $this->canConfirmCompletion(false),
            'can_pay_balance' => app()->environment('local', 'testing') && in_array($this->payment?->payment_method, ['simulated', 'stripe_test'], true)
                && $this->canPayBalance(),
            'can_request_refund' => $this->canRequestRefund(),
            'reviewed' => $this->customer_rating !== null,
            'customer_rating' => $this->customer_rating === null ? null : (int) $this->customer_rating,
        ] + $actions;
    }

    public static function actions(Booking $booking): array
    {
        $awaiting = $booking->isAwaitingDeposit();
        $amount = $booking->depositDue();

        return [
            'status' => $booking->participantStatus(),
            'awaiting_deposit' => $awaiting,
            'deposit_amount' => $amount === null ? null : number_format((float) $amount, 2, '.', ''),
            'payment_deadline' => $booking->payment_deadline?->toIso8601String(),
            'can_pay' => $awaiting && $amount > 0 && $booking->payment === null && app()->environment('local', 'testing'),
            'can_cancel' => $booking->canCancel(byCustomer: true),
            'refunds_deposit_on_cancel' => $booking->payment?->status === 'paid' ? $booking->customerKeepsRefundOnCancellation() : null,
            'payment_status' => $booking->payment?->status,
            'refund_amount' => $booking->cancellation_refund_amount,
            'retained_deposit' => $booking->cancellation_penalty,
            'can_continue_request' => $booking->wasCancelledByTechnician(),
            'retained_deposit' => $booking->cancellation_penalty,
            'retained_deposit' => $booking->cancellation_penalty,
            'retained_deposit' => $booking->cancellation_penalty,
        ];
    }
}

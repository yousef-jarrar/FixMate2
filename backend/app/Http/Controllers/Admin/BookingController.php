<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BookingListRequest;
use App\Http\Requests\Admin\UpdateBookingDepositRequest;
use App\Http\Resources\Admin\BookingDetailResource;
use App\Http\Resources\Admin\BookingListResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\Booking;
use App\Models\BookingSetting;
use App\Services\Admin\AdminBookingPages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BookingController extends Controller
{
    public function index(BookingListRequest $request, AdminBookingPages $pages): JsonResponse
    {
        $data = $pages->listData($request->validated());
        $bookings = $data['bookings'];
        $payload = [
            'activeCount' => $data['activeCount'],
            'archivedCount' => $data['archivedCount'],
            'depositPercentage' => $data['depositPercentage'],
            'rapidFee' => BookingSetting::rapidFee(),
            'pagination' => AdminPageResponse::pagination($bookings),
        ];

        return AdminPageResponse::json($payload + [
            'statuses' => $data['statuses'],
            'data' => BookingListResource::collection($bookings->getCollection())->resolve($request),
        ]);
    }

    public function show(Request $request, Booking $booking, AdminBookingPages $pages): JsonResponse
    {
        $pages->loadDetails($booking);

        return AdminPageResponse::json(['data' => BookingDetailResource::make($booking)->resolve($request)]);
    }

    public function financialSettings(): JsonResponse
    {
        return AdminPageResponse::json(BookingSetting::rates() + ['rapid_fee' => BookingSetting::rapidFee()]);
    }

    public function updateFinancialSettings(Request $request): JsonResponse
    {
        $policy = $request->validate([
            'deposit_percentage' => ['required', 'integer', 'between:1,100'],
            'service_commission' => ['required', 'integer', 'between:0,100'],
            'rapid_commission' => ['required', 'integer', 'between:0,100'],
            'rapid_fee' => ['required', 'numeric', 'decimal:0,2', 'between:0,99999'],
        ]);
        DB::transaction(function () use ($policy) {
            $fee = $policy['rapid_fee'];
            unset($policy['rapid_fee']);
            BookingSetting::query()->upsert([['id' => BookingSetting::BOOKING_POLICY_ID] + $policy], ['id'], array_keys($policy));
            BookingSetting::setRapidFee((string) $fee);
        }, 3);

        return $this->financialSettings();
    }

    public function updateDeposit(UpdateBookingDepositRequest $request): JsonResponse
    {
        BookingSetting::setDepositPercentage($request->integer('deposit_percentage'));

        return $this->updated(__('The deposit percentage was saved for new bookings.'));
    }

    public function updateRapidFee(Request $request): JsonResponse
    {
        $data = $request->validate(['rapid_fee' => ['required', 'numeric', 'decimal:0,2', 'between:0,99999']]);
        BookingSetting::setRapidFee((string) $data['rapid_fee']);

        return $this->updated(__('Quick repair fee saved.'));
    }

    public function destroy(Booking $booking): JsonResponse
    {
        $booking->delete();

        $message = __('تم نقل الحجز #:id إلى الأرشيف، وبقيت بيانات الدفع المرتبطة به محفوظة.', ['id' => $booking->id]);

        return $this->updated($message);
    }

    private function updated(string $message): JsonResponse
    {
        return AdminPageResponse::json(['message' => $message]);
    }
}

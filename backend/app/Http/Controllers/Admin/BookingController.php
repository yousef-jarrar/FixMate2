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

    public function updateDeposit(UpdateBookingDepositRequest $request): JsonResponse
    {
        BookingSetting::setDepositPercentage($request->integer('deposit_percentage'));

        return $this->updated(__('تم حفظ نسبة العربون للحجوزات الجديدة.'));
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

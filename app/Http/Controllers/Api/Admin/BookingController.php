<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BookingListRequest;
use App\Http\Requests\Admin\UpdateBookingDepositRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\Booking;
use App\Models\BookingSetting;
use App\Services\Admin\AdminBookingPages;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\ViewErrorBag;

class BookingController extends Controller
{
    public function index(BookingListRequest $request, AdminBookingPages $pages): JsonResponse
    {
        $data = $pages->listData($request->validated());
        $bookings = $data['bookings']->withPath(route('admin.bookings.index'));
        $data['errors'] = new ViewErrorBag;

        return AdminPageResponse::page('pages.admin.bookings.index', $data, [
            'activeCount' => $data['activeCount'],
            'archivedCount' => $data['archivedCount'],
            'depositPercentage' => $data['depositPercentage'],
            'data' => $bookings->getCollection()->map($this->record(...)),
            'pagination' => AdminPageResponse::pagination($bookings),
        ]);
    }

    public function show(Booking $booking, AdminBookingPages $pages): JsonResponse
    {
        return AdminPageResponse::page('pages.admin.bookings.show', $pages->detailData($booking), ['data' => $this->record($booking)]);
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
        if (request()->hasSession()) {
            request()->session()->flash('success', $message);
        }

        return $this->updated($message);
    }

    private function record(Booking $booking): array
    {
        return array_intersect_key($booking->getAttributes(), array_flip(['id', 'status', 'booking_date', 'created_at', 'updated_at']));
    }

    private function updated(string $message): JsonResponse
    {
        return AdminPageResponse::json([
            'message' => __($message),
            'location' => route('admin.bookings.index'),
        ]);
    }
}

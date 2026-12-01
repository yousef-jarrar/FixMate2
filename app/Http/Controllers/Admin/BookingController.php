<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BookingListRequest;
use App\Http\Requests\Admin\UpdateBookingDepositRequest;
use App\Models\Booking;
use App\Models\BookingSetting;
use App\Services\Admin\AdminBookingPages;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class BookingController extends Controller
{
    public function index(BookingListRequest $request, AdminBookingPages $pages): View
    {
        return view('pages.admin.bookings.index', $pages->listData($request->validated()));
    }

    public function show(Booking $booking, AdminBookingPages $pages): View
    {
        return view('pages.admin.bookings.show', $pages->detailData($booking));
    }

    public function updateDeposit(UpdateBookingDepositRequest $request): RedirectResponse
    {
        BookingSetting::setDepositPercentage($request->integer('deposit_percentage'));

        return redirect()->route('admin.bookings.index')->with('success', __('تم حفظ نسبة العربون للحجوزات الجديدة.'));
    }

    public function destroy(Booking $booking): RedirectResponse
    {
        $booking->delete();

        return redirect()->route('admin.bookings.index')->with('success', __('تم نقل الحجز #:id إلى الأرشيف، وبقيت بيانات الدفع المرتبطة به محفوظة.', ['id' => $booking->id]));
    }
}

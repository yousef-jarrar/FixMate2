<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreBookingRequest;
use App\Http\Resources\Customer\BookingResource;
use App\Models\Booking;
use App\Models\Review;
use App\Services\Customer\CustomerBookings;
use App\Support\LocalizedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate(['search' => ['nullable', 'string', 'max:100'], 'booking' => ['nullable', 'integer', 'min:1']]);
        $term = trim($filters['search'] ?? '');
        $search = new LocalizedSearch($term);

        $bookings = Booking::where('customer_id', $request->user()->id)
            ->with('vendorService:id,vendor_id', 'vendorService.vendor:id,first_name,last_name,phone', 'payment')
            ->addSelect(['customer_rating' => Review::select('rating')
                ->whereColumn('booking_id', 'bookings.id')
                ->where('reviewer_id', $request->user()->id)->latest('id')->limit(1)])
            ->when($term !== '', fn ($query) => $search->where($query, 'service_name'))
            ->when(isset($filters['booking']), fn ($query) => $query->whereKey($filters['booking']))
            ->latest('created_at')->latest('id')->paginate(12);

        return BookingResource::collection($bookings)->response()->header('Cache-Control', 'no-store, private');
    }

    public function store(StoreBookingRequest $request, string $offer, CustomerBookings $bookings): JsonResponse
    {
        $booking = $bookings->store($request->user(), $offer, $request->validated());

        return response()->json(['data' => $booking->only(['id', 'status'])], 201)->header('Cache-Control', 'no-store, private');
    }
}

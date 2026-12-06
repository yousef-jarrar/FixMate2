<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\ReplaceBookingRequest;
use App\Services\Customer\ReplacementBookings;
use App\Services\Customer\ReplacementSummary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReplacementBookingController extends Controller
{
    public function show(Request $request, string $booking, ReplacementBookings $replacements): JsonResponse
    {
        $customer = $request->user();
        $original = $replacements->source($customer, $booking);

        return response()->json(['data' => $replacements->preview($customer, $original)])->header('Cache-Control', 'no-store, private');
    }

    public function summary(Request $request, string $booking, ReplacementBookings $replacements, ReplacementSummary $summaries): JsonResponse
    {
        $original = $replacements->source($request->user(), $booking);

        return response()->json(['data' => $summaries->draft($original)])->header('Cache-Control', 'no-store, private');
    }

    public function store(ReplaceBookingRequest $request, string $booking, ReplacementBookings $replacements): JsonResponse
    {
        $created = $replacements->send($request->user(), $booking, $request->validated());

        return response()->json(['data' => $created->only(['id', 'status'])], 201)->header('Cache-Control', 'no-store, private');
    }
}

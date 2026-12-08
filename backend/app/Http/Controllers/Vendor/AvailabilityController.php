<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\RecurringAvailability;
use App\Services\Vendor\VendorAvailability;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AvailabilityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $columns = ['id', 'day_of_week', 'start_time', 'end_time'];
        $query = RecurringAvailability::where('vendor_id', $request->user()->id)
            ->where('is_active', true)->orderBy('day_of_week')->orderBy('start_time')->orderBy('id');
        $windows = $request->query('view') === 'week'
            ? ['data' => $query->get($columns)]
            : $query->paginate(20, $columns);

        return response()->json($windows)->header('Cache-Control', 'no-store, private');
    }

    public function store(Request $request, VendorAvailability $availability): JsonResponse
    {
        $availability->save($request->user(), $this->validatedWindow($request));

        return response()->json(['message' => 'Availability added.'], 201);
    }

    public function update(Request $request, string $window, VendorAvailability $availability): Response
    {
        $availability->save($request->user(), $this->validatedWindow($request), $window);

        return response()->noContent();
    }

    public function destroy(Request $request, string $window, VendorAvailability $availability): Response
    {
        $availability->archive($request->user(), $window);

        return response()->noContent();
    }

    private function validatedWindow(Request $request): array
    {
        return $request->validate([
            'day_of_week' => ['required', 'integer', 'between:0,6'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
        ]);
    }
}

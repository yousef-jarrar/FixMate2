<?php

namespace App\Http\Responses;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class AdminPageResponse
{
    private const RECORD_FIELDS = ['id', 'status', 'role', 'application_status', 'approval_status', 'booking_id', 'booking_date', 'payment_method', 'amount', 'rating', 'created_at', 'updated_at'];

    public static function page(string $view, array $viewData, array $payload): JsonResponse
    {
        return self::json(['html' => view($view, $viewData)->render()] + $payload);
    }

    public static function records(string $view, array $viewData, string $key, string $webRoute, array $extra = []): JsonResponse
    {
        $records = $viewData[$key]->withPath(route($webRoute));

        return self::page($view, $viewData, [
            'data' => $records->getCollection()->map(self::record(...)),
            'pagination' => self::pagination($records),
        ] + $extra);
    }

    public static function record(Model $record): array
    {
        return Arr::only($record->getAttributes(), self::RECORD_FIELDS);
    }

    public static function pagination(LengthAwarePaginator $records): array
    {
        return [
            'current_page' => $records->currentPage(),
            'last_page' => $records->lastPage(),
            'per_page' => $records->perPage(),
            'total' => $records->total(),
        ];
    }

    public static function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'no-store');
    }
}

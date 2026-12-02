<?php

namespace App\Http\Responses;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;

class AdminPageResponse
{
    public static function pagination(LengthAwarePaginator $records): array
    {
        return [
            'current_page' => $records->currentPage(),
            'last_page' => $records->lastPage(),
            'per_page' => $records->perPage(),
            'total' => $records->total(),
        ];
    }

    public static function listing(LengthAwarePaginator $records, iterable $rows, array $extra = []): JsonResponse
    {
        return self::json(['data' => $rows, 'pagination' => self::pagination($records)] + $extra);
    }

    public static function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'no-store');
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\WalletTransactionResource;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\WalletHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletController extends Controller
{
    public function __invoke(Request $request, WalletHistory $history): JsonResponse
    {
        $data = $history->pageData();
        $records = $data['transactions'];

        return AdminPageResponse::listing($records, WalletTransactionResource::collection($records->getCollection())->resolve($request),
            ['demo_earnings' => $data['demo_earnings']]);
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\AdminPageResponse;
use App\Services\Admin\WalletHistory;
use Illuminate\Http\JsonResponse;

class WalletController extends Controller
{
    public function __invoke(WalletHistory $history): JsonResponse
    {
        return AdminPageResponse::records('pages.admin.wallet.index', $history->pageData(), 'transactions', 'admin.wallet.index');
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\WalletHistory;
use Illuminate\View\View;

class WalletController extends Controller
{
    public function __invoke(WalletHistory $history): View
    {
        return view('pages.admin.wallet.index', $history->pageData());
    }
}

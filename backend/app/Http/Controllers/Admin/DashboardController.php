<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\DashboardOverview;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function __invoke(DashboardOverview $overview): View
    {
        return view('pages.admin.dashboard.index', $overview->pageData());
    }
}

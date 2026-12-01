<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\CancellationHistory;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class CancellationController extends Controller
{
    public function index(CancellationHistory $history): View
    {
        return view('pages.admin.bookings.cancellations', $history->pageData());
    }

    public function destroy(string $id, CancellationHistory $history): RedirectResponse
    {
        return redirect()->route('admin.cancellations.index')->with('success', $history->archive($id));
    }
}

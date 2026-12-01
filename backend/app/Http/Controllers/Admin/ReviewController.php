<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\ReviewModeration;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class ReviewController extends Controller
{
    public function index(ReviewModeration $moderation): View
    {
        return view('pages.admin.reviews.index', $moderation->pageData());
    }

    public function update(string $id, ReviewModeration $moderation): RedirectResponse
    {
        return back()->with('success', $moderation->setVisibility($id));
    }

    public function destroy(string $id, ReviewModeration $moderation): RedirectResponse
    {
        return back()->with('success', $moderation->delete($id));
    }
}

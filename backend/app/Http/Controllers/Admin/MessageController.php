<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MessageListRequest;
use App\Models\ContactMessage;
use App\Services\Admin\MessagePages;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class MessageController extends Controller
{
    public function index(MessageListRequest $request, MessagePages $pages): View
    {
        return view('pages.admin.messages.index', $pages->pageData($request->validated()));
    }

    public function show(ContactMessage $message, MessagePages $pages): View
    {
        return view('pages.admin.messages.show', $pages->detailData($message));
    }

    public function update(ContactMessage $message): RedirectResponse
    {
        $changed = $message->markReviewed();

        return redirect()->route('admin.messages.show', $message)->with($changed ? 'success' : 'error', __($changed ? 'تم تعليم الرسالة كمراجَعة.' : 'هذه الرسالة تمت مراجعتها مسبقاً.'));
    }
}

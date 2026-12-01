<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MessageListRequest;
use App\Http\Responses\AdminPageResponse;
use App\Models\ContactMessage;
use App\Services\Admin\MessagePages;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class MessageController extends Controller
{
    public function index(MessageListRequest $request, MessagePages $pages): JsonResponse
    {
        $data = $pages->pageData($request->validated());

        return AdminPageResponse::records('pages.admin.messages.index', $data, 'messages', 'admin.messages.index', Arr::only($data, ['pendingCount']));
    }

    public function show(ContactMessage $message, MessagePages $pages): JsonResponse
    {
        return AdminPageResponse::page('pages.admin.messages.show', $pages->detailData($message), ['data' => AdminPageResponse::record($message)]);
    }

    public function update(ContactMessage $message): JsonResponse
    {
        if (! $message->markReviewed()) {
            return AdminPageResponse::json(['message' => __('هذه الرسالة تمت مراجعتها مسبقاً.')], 422);
        }

        return AdminPageResponse::json(['message' => __('تم تعليم الرسالة كمراجَعة.'), 'location' => route('admin.messages.show', $message)]);
    }
}

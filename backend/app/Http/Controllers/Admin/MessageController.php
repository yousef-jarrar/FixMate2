<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MessageListRequest;
use App\Http\Resources\Admin\MessageResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\ContactMessage;
use App\Services\Admin\MessagePages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class MessageController extends Controller
{
    public function index(MessageListRequest $request, MessagePages $pages): JsonResponse
    {
        $data = $pages->pageData($request->validated());

        $messages = $data['messages'];

        return AdminPageResponse::listing($messages, MessageResource::collection($messages->getCollection())->resolve($request), Arr::only($data, ['totalCount', 'pendingCount', 'reviewedCount']));
    }

    public function show(Request $request, ContactMessage $message): JsonResponse
    {
        $message->load('sender');

        return AdminPageResponse::json(['data' => MessageResource::make($message)->resolve($request) + [
            'message' => $message->message,
            'sender_email' => $message->sender?->email,
            'sender_phone' => $message->sender?->phone,
            'reviewed_at' => $message->reviewed_at?->format('Y-m-d H:i'),
        ]]);
    }

    public function update(ContactMessage $message): JsonResponse
    {
        if (! $message->markReviewed()) {
            return AdminPageResponse::json(['message' => __('هذه الرسالة تمت مراجعتها مسبقاً.')], 422);
        }

        return AdminPageResponse::json(['message' => __('تم تعليم الرسالة كمراجَعة.')]);
    }
}

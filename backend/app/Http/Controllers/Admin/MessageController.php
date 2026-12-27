<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MessageListRequest;
use App\Http\Resources\Admin\MessageResource;
use App\Http\Responses\AdminPageResponse;
use App\Models\ContactMessage;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Facades\DB;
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

    public function technicians(Request $request): JsonResponse
    {
        $data = $request->validate(['q' => ['nullable', 'string', 'max:100']]);
        $query = User::where('role', 'vendor')->where('status', 'active');
        foreach (preg_split('/\s+/u', trim($data['q'] ?? ''), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $query->where(fn ($names) => $names->where('first_name', 'like', '%'.$word.'%')
                ->orWhere('last_name', 'like', '%'.$word.'%'));
        }

        return AdminPageResponse::json(['data' => $query->orderBy('first_name')->orderBy('id')
            ->limit(30)->get(['id', 'first_name', 'last_name'])]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'recipient_id' => ['required', 'integer', 'min:1'],
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $id = DB::transaction(function () use ($request, $data) {
            User::where('role', 'vendor')->where('status', 'active')->lockForUpdate()->findOrFail($data['recipient_id']);
            $thread = ContactMessage::forceCreate($data + [
                'sender_id' => $request->user()->id,
                'status' => 'reviewed',
                'reviewed_at' => now(),
            ]);
            Notification::create([
                'user_id' => $thread->recipient_id,
                'type' => 'system',
                'action_record_id' => $thread->id,
                'title' => 'Message from administration',
                'message' => $thread->subject,
            ]);

            return $thread->id;
        });

        return response()->json(['id' => $id], 201);
    }

    public function show(Request $request, ContactMessage $message): JsonResponse
    {
        abort_if($message->parent_id !== null || $message->booking_id !== null || $message->assistant_active, 404);
        $message->load('sender', 'recipient', 'replies');
        $contact = $message->recipient ?? $message->sender;

        return AdminPageResponse::json(['data' => MessageResource::make($message)->resolve($request) + [
            'message' => $message->message,
            'sender_email' => $contact?->email,
            'sender_phone' => $contact?->phone,
            'reviewed_at' => $message->reviewed_at?->format('Y-m-d H:i'),
        ]]);
    }

    public function update(ContactMessage $message): JsonResponse
    {
        abort_if($message->parent_id !== null || $message->booking_id !== null || $message->assistant_active, 404);
        if (! $message->markReviewed()) {
            return AdminPageResponse::json(['message' => __('هذه الرسالة تمت مراجعتها مسبقاً.')], 422);
        }

        return AdminPageResponse::json(['message' => __('تم تعليم الرسالة كمراجَعة.')]);
    }
}

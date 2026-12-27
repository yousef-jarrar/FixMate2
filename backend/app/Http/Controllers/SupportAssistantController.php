<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Services\Admin\AdminRequestNotifications;
use App\Services\SupportAssistant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SupportAssistantController extends Controller
{
    public function ask(Request $request, SupportAssistant $assistant, ?int $message = null): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->role === 'customer', 403);
        $data = $request->validate([
            'message' => 'required|string|max:1000',
            'locale' => 'required|in:ar,en',
        ]);
        if ($message) {
            $this->activeThread($user->id, $message);
        }

        // Keep inference outside the transaction. A handoff takes precedence over a late answer.
        $answer = $assistant->answer($user->id, $data['message'], $data['locale']);
        $question = DB::transaction(function () use ($user, $data, $answer, $message) {
            $thread = $message ? $this->activeThread($user->id, $message, true) : null;

            return ContactMessage::forceCreate([
                'sender_id' => $user->id,
                'subject' => $thread?->subject ?? Str::limit(Str::squish($data['message']), 70),
                'parent_id' => $thread?->id,
                'message' => $data['message'],
                'status' => 'reviewed',
                'assistant_active' => ! $thread,
                'assistant_answer' => $answer,
            ]);
        });

        return response()->json(['id' => $message ?? $question->id], 201)->header('Cache-Control', 'private, no-store');
    }

    private function activeThread(int $userId, int $id, bool $lock = false): ContactMessage
    {
        $thread = ContactMessage::supportFor($userId)->when($lock, fn ($q) => $q->lockForUpdate())->findOrFail($id);
        abort_unless($thread->assistant_active, 409);

        return $thread;
    }

    public function handoff(Request $request, int $message, AdminRequestNotifications $alerts): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->role === 'customer', 403);
        DB::transaction(function () use ($user, $message, $alerts) {
            $thread = ContactMessage::supportFor($user->id)->lockForUpdate()->findOrFail($message);
            abort_if($thread->assistant_answer === null, 404);
            if (! $thread->assistant_active) {
                return;
            }
            $thread->forceFill(['assistant_active' => false, 'status' => 'pending', 'reviewed_at' => null])->save();
            $alerts->send('system', $thread->id, 'New support message', $thread->subject);
        });

        return response()->json(['id' => $message]);
    }
}

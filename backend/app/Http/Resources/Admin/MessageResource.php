<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MessageResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        $latest = $this->relationLoaded('latestReply') ? $this->latestReply : null;

        $booking = $this->booking_id ? $this->booking : null;
        $peer = $booking && $booking->customer_id === $request->user()->id
            ? $booking->vendorService->vendor : $booking?->customer;

        $contact = $this->recipient_id ? $this->recipient : $this->sender;

        return $this->resource->only(['id', 'status']) + [
            'assistant_active' => (bool) $this->assistant_active,
            'assistant_answer' => $this->whenLoaded('replies', fn () => $this->assistant_answer),
            'subject' => $booking ? __($booking->service_name) : $this->subject,
            'booking_id' => $this->booking_id,
            'peer' => $this->name($peer),
            'can_reply' => $booking?->canMessageParticipant() ?? true,
            'mine' => $this->sender_id === $request->user()->id,
            'staff' => $this->recipient_id !== null,
            'sender_name' => $this->name($contact),
            'sender_role' => $contact?->role,
            'preview' => Str::limit($latest?->message ?? $this->message ?? '', 70),
            'last_activity' => ($latest?->created_at ?? $this->created_at)?->format('Y-m-d H:i'),
            'message' => $this->whenLoaded('replies', fn () => $this->message),
            'replies' => $this->whenLoaded('replies', fn () => $this->replies->map(fn ($reply) => [
                'id' => $reply->id,
                'staff' => ! $this->booking_id && $reply->sender_id !== ($this->recipient_id ?? $this->sender_id),
                'mine' => $reply->sender_id === $request->user()->id,
                'message' => $reply->message,
                'assistant_answer' => $reply->assistant_answer,
                'created_at' => $reply->created_at?->format('Y-m-d H:i'),
            ])),
            'created_at' => $this->created_at?->format('Y-m-d H:i'),
        ];
    }
}

<?php

namespace App\Services\Admin;

use App\Models\ContactMessage;

class MessagePages
{
    public function pageData(array $filters): array
    {
        $search = trim($filters['q'] ?? '');

        $query = ContactMessage::threads()->whereNull('booking_id');

        if ($search !== '') {
            $query->where(function ($messages) use ($search) {
                $messages->where('subject', 'like', '%'.$search.'%')
                    ->orWhereHas('recipient', fn ($recipient) => $recipient
                        ->where('first_name', 'like', '%'.$search.'%')
                        ->orWhere('last_name', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%'))
                    ->orWhereHas('sender', function ($sender) use ($search) {
                        $sender->where('first_name', 'like', '%'.$search.'%')
                            ->orWhere('last_name', 'like', '%'.$search.'%')
                            ->orWhere('email', 'like', '%'.$search.'%');
                    });
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $messages = $query->paginate(15)->appends($filters);

        return [
            'messages' => $messages,
            'totalCount' => ContactMessage::support()->count(),
            'pendingCount' => ContactMessage::support()->where('status', 'pending')->count(),
            'reviewedCount' => ContactMessage::support()->where('status', 'reviewed')->count(),
        ];
    }
}

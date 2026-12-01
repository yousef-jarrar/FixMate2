<?php

namespace App\Services\Admin;

use App\Models\ContactMessage;

class MessagePages
{
    private const STATUSES = [
        'pending' => 'بانتظار المراجعة',
        'reviewed' => 'تمت المراجعة',
    ];

    private const ROLES = [
        'customer' => 'عميل',
        'vendor' => 'مزوّد',
        'admin' => 'أدمن',
    ];

    public function pageData(array $filters): array
    {
        $search = trim($filters['q'] ?? '');

        $query = ContactMessage::with('sender');

        if ($search !== '') {
            $query->where(function ($messages) use ($search) {
                $messages->where('subject', 'like', '%'.$search.'%')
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

        $messages = $query->latest('id')->paginate(15)->appends($filters);

        return [
            'messages' => $messages,
            'filters' => $filters,
            'statuses' => self::STATUSES,
            'roles' => self::ROLES,
            'totalCount' => ContactMessage::count(),
            'pendingCount' => ContactMessage::where('status', 'pending')->count(),
            'reviewedCount' => ContactMessage::where('status', 'reviewed')->count(),
        ];
    }

    public function detailData(ContactMessage $message): array
    {
        $message->load('sender');

        return [
            'message' => $message,
            'statusLabel' => self::STATUSES[$message->status] ?? $message->status,
            'senderRole' => self::ROLES[$message->sender?->role] ?? $message->sender?->role,
        ];
    }
}

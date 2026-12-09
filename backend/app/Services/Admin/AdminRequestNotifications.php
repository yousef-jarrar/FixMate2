<?php

namespace App\Services\Admin;

use App\Models\Notification;
use App\Models\User;

class AdminRequestNotifications
{
    public function send(string $type, int $recordId, string $title, string $message, ?int $bookingId = null): void
    {
        $admins = User::where('role', 'admin')->where('status', 'active')->pluck('id');

        foreach ($admins as $adminId) {
            Notification::firstOrCreate([
                'user_id' => $adminId,
                'type' => $type,
                'action_record_id' => $recordId,
            ], [
                'booking_id' => $bookingId,
                'title' => $title,
                'message' => $message,
            ]);
        }
    }
}

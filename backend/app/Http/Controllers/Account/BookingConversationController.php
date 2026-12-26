<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\MessageResource;
use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class BookingConversationController extends Controller
{
    public function show(Request $request, int $booking): JsonResponse
    {
        $visit = Booking::forParticipants([$request->user()->id])
            ->with('payment', 'customer', 'vendorService.vendor')->findOrFail($booking);
        $thread = ContactMessage::where('booking_id', $booking)->with('sender', 'replies')->first();
        abort_unless($thread || $visit->canMessageParticipant(), 403);

        if (! $thread) {
            $thread = new ContactMessage;
            $thread->setRelation('sender', $request->user());
            $thread->setRelation('replies', collect());
        }
        $thread->setRelation('booking', $visit);
        $thread->booking_id = $visit->id;
        $thread->subject = $visit->service_name;

        return response()->json(['data' => MessageResource::make($thread)->resolve($request)])
            ->header('Cache-Control', 'private, no-store');
    }

    public function store(Request $request, int $booking): Response
    {
        $data = $request->validate(['message' => ['required', 'string', 'max:5000']]);
        $user = $request->user();

        DB::transaction(function () use ($booking, $user, $data) {
            $visit = Booking::forParticipants([$user->id])->lockForUpdate()->findOrFail($booking);
            abort_unless($visit->canMessageParticipant(), 403);

            $thread = ContactMessage::where('booking_id', $booking)->first();
            $entry = ContactMessage::forceCreate($data + [
                'booking_id' => $thread ? null : $booking,
                'parent_id' => $thread?->id,
                'sender_id' => $user->id,
                'subject' => $visit->service_name,
                'status' => 'reviewed',
            ]);
            Notification::create([
                'user_id' => $user->id === $visit->customer_id ? $visit->vendorService->vendor_id : $visit->customer_id,
                'type' => 'system',
                'booking_id' => $booking,
                'action_record_id' => $entry->id,
                'title' => 'New booking message',
                'message' => '#'.$booking.' · '.$visit->service_name,
            ]);
        });

        return response()->noContent(201);
    }
}

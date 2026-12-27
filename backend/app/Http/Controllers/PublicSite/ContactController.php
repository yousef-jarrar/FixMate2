<?php

namespace App\Http\Controllers\PublicSite;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\MessageResource;
use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\Notification;
use App\Services\Admin\AdminRequestNotifications;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class ContactController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $channel = $request->validate(['channel' => ['sometimes', 'in:support,customers']])['channel'] ?? null;
        $messages = ContactMessage::threads()
            ->when($channel === 'support', fn ($query) => $query->whereNull('booking_id'))
            ->when($channel === 'customers', fn ($query) => $query->whereNotNull('booking_id'))
            ->with('booking.customer', 'booking.vendorService.vendor', 'booking.payment')
            ->where(fn ($query) => $query
                ->where(fn ($support) => $support->supportFor($request->user()->id))
                ->orWhereHas('booking', fn ($visit) => $visit->forParticipants([$request->user()->id])))
            ->paginate(15)->through(fn ($item) => MessageResource::make($item)->resolve($request));

        $payload = $messages->toArray();
        if ($channel === 'customers' && $request->user()->role === 'vendor') {
            $payload['available'] = Booking::forVendor($request->user()->id)
                ->whereIn('status', ['paid', 'confirmed', 'in_progress', 'completed'])
                ->whereHas('payment', fn ($query) => $query->where('status', 'paid'))
                ->whereNotIn('id', ContactMessage::whereNotNull('booking_id')->select('booking_id'))
                ->with('payment', 'customer:id,first_name,last_name')
                ->orderBy('booking_date')->orderBy('start_time')->get()
                ->filter(fn ($visit) => $visit->canMessageParticipant())
                ->map(fn ($visit) => [
                    'id' => $visit->id,
                    'customer' => trim($visit->customer->first_name.' '.$visit->customer->last_name),
                    'service' => __($visit->service_name),
                ])->values();
        }

        return response()->json($payload)->header('Cache-Control', 'private, no-store');
    }

    public function store(Request $request, AdminRequestNotifications $alerts): Response|JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $id = DB::transaction(function () use ($request, $data, $alerts) {
            $message = ContactMessage::forceCreate($data + [
                'sender_id' => $request->user()->id,
                'status' => 'pending',
            ]);
            $alerts->send('system', $message->id, 'New support message', $message->subject);

            return $message->id;
        });

        return $request->user()->role === 'vendor'
            ? response()->json(['id' => $id], 201)
            : response()->noContent(201);
    }

    public function show(Request $request, int $message): JsonResponse
    {
        $thread = ContactMessage::supportFor($request->user()->id)
            ->with('sender', 'replies')->findOrFail($message);

        return response()->json(['data' => MessageResource::make($thread)->resolve($request)])
            ->header('Cache-Control', 'private, no-store');
    }

    public function reply(Request $request, int $message, AdminRequestNotifications $alerts): Response
    {
        $data = $request->validate(['message' => ['required', 'string', 'max:5000']]);
        $user = $request->user();
        $admin = $user->role === 'admin';

        DB::transaction(function () use ($user, $admin, $message, $data, $alerts) {
            $thread = ContactMessage::support()
                ->when(! $admin, fn ($query) => $query->supportFor($user->id))
                ->lockForUpdate()->findOrFail($message);

            abort_if($thread->assistant_active, 409);
            $reply = ContactMessage::forceCreate($data + [
                'parent_id' => $thread->id,
                'sender_id' => $user->id,
                'subject' => $thread->subject,
                'status' => 'reviewed',
            ]);
            $thread->forceFill([
                'status' => $admin ? 'reviewed' : 'pending',
                'reviewed_at' => $admin ? now() : null,
            ])->save();

            if ($admin) {
                Notification::create([
                    'user_id' => $thread->recipient_id ?? $thread->sender_id,
                    'type' => 'system',
                    'action_record_id' => $reply->id,
                    'title' => 'Reply from support',
                    'message' => $thread->subject,
                ]);
            } else {
                $alerts->send('system', $reply->id, 'New reply in support conversation', $thread->subject);
            }
        });

        return response()->noContent(201);
    }
}

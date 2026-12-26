<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Resources\Customer\BookingResource;
use App\Models\Booking;
use App\Models\Notification;
use App\Support\ActivityDateRange;
use App\Support\JordanAreas;
use App\Support\LocalizedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $notifications = Notification::where('user_id', $user->id);
        $unread = (clone $notifications)->where('is_read', false)->count();
        $latestId = (clone $notifications)->max('id');
        $filters = $request->validate([
            'notification' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:read,unread'],
            ...ActivityDateRange::rules($request),
        ]);
        if (isset($filters['notification'])) {
            $notifications->whereKey($filters['notification']);
        }
        $term = trim($filters['search'] ?? '');
        if ($term !== '') {
            $search = new LocalizedSearch($term, ['ar', 'en']);
            $bookingId = LocalizedSearch::bookingId($term);
            $notifications->where(fn ($query) => $query
                ->where(fn ($title) => $search->where($title, 'title'))
                ->orWhere(fn ($message) => $search->where($message, 'message'))
                ->when($bookingId !== null, fn ($matches) => $matches->orWhere('booking_id', $bookingId)));
        }
        ActivityDateRange::apply($notifications, $filters);
        if (isset($filters['status'])) {
            $notifications->where('is_read', $filters['status'] === 'read');
        }

        $inbox = $notifications->with(['contactMessage:id,parent_id', 'booking' => fn ($query) => $query->where('customer_id', $user->id)
            ->with('payment', 'vendorService:id,vendor_id')])
            ->latest('created_at')->latest('id')->paginate(15, ['id', 'booking_id', 'action_record_id', 'type', 'title', 'message', 'created_at', 'is_read'])
            ->through(function (Notification $notice) use ($user) {
                $approval = $user->role === 'customer' && $notice->type === 'booking' && $notice->title === 'Booking approved';
                $cancelled = $user->role === 'customer' && $notice->type === 'booking' && $notice->title === 'Technician cancelled the booking';
                $booking = $approval ? ($notice->booking ?? $this->legacyBooking($notice, $user->id)) : ($cancelled ? $notice->booking : null);

                $contact = $notice->type === 'system' ? $notice->contactMessage : null;
                $prefix = $user->role === 'customer' ? 'profile' : $user->role;
                $threadId = $contact && $notice->booking_id ? 'booking-'.$notice->booking_id : ($contact?->parent_id ?? $contact?->id);

                return [
                    ...$notice->only(['id', 'type', 'created_at', 'is_read']),
                    'title' => $this->localizedTitle($notice),
                    'message' => $contact ? $notice->message : $this->localizedMessage($notice),
                    'conversation_path' => $threadId ? "/$prefix/messages/$threadId" : null,
                    'action_path' => $user->role === 'admin' ? $this->adminActionPath($notice) : null,
                    'booking_approved' => $approval,
                    'booking_replacement_available' => $cancelled && $booking?->wasCancelledByTechnician(),
                    'booking' => $booking === null ? null : ['id' => $booking->id] + BookingResource::actions($booking),
                ];
            });

        return response()->json($inbox->toArray() + [
            'unread' => $unread, 'latest_id' => $latestId, 'search' => $term, 'from' => $filters['from'] ?? '',
            'to' => $filters['to'] ?? '', 'status' => $filters['status'] ?? '',
        ])->header('Cache-Control', 'no-store, private');
    }

    private function adminActionPath(Notification $notice): ?string
    {
        if ($notice->action_record_id === null) {
            return null;
        }

        return match ($notice->type) {
            'vendor_application' => '/admin/admin-applications/'.$notice->action_record_id,
            'refund' => '/admin/admin-refunds?search=%23'.$notice->action_record_id,
            default => null,
        };
    }

    private function localizedTitle(Notification $notice): string
    {
        if ($notice->type === 'booking' && preg_match('/\ABooking #(\d+) expired\z/', $notice->title, $matches)) {
            return __('Booking #:id expired', ['id' => $matches[1]]);
        }

        if ($notice->type === 'booking' && preg_match('/\AQuick repair request #(\d+)\z/', $notice->title, $matches)) {
            return __('Quick repair request #:id', ['id' => $matches[1]]);
        }

        return __($notice->title);
    }

    private function localizedMessage(Notification $notice): string
    {
        if ($notice->type === 'booking' && preg_match('/\ABooking #(\d+) · (.*)\z/su', $notice->message, $matches)) {
            return __('Booking #:id', ['id' => $matches[1]]).' · '.__($matches[2]);
        }

        if ($notice->type === 'booking' && preg_match('/\AA matching request is available under Quick repairs for (.+)\.\z/su', $notice->message, $matches)) {
            $areas = JordanAreas::names();
            $areas = app()->isLocale('en') ? $areas : array_flip($areas);
            $area = preg_replace('/\p{Mn}/u', '', $matches[1]);

            return __('A matching request is available under Quick repairs for :area.', ['area' => $areas[$area] ?? $matches[1]]);
        }

        if ($notice->type === 'refund' && preg_match('/\A(.*الحجز رقم )(\d+)([.،].*)\z/su', $notice->message, $matches)) {
            return __($matches[1].':id'.$matches[3], ['id' => $matches[2]]);
        }

        if ($notice->type === 'vendor_application') {
            $message = match ($notice->title) {
                'تمت الموافقة على طلب الانضمام' => 'Your technician application to :brand was approved.',
                'لم تتم الموافقة على طلب الانضمام' => 'Your technician application to :brand was declined.',
                default => null,
            };

            if ($message !== null) {
                return __($message, ['brand' => __('Tekram')]);
            }
        }

        return __($notice->message);
    }

    private function legacyBooking(Notification $notice, int $customerId): ?Booking
    {
        if ($notice->booking_id !== null || $notice->created_at === null) {
            return null;
        }

        $matches = Booking::where('customer_id', $customerId)->where('service_name', $notice->message)
            ->whereBetween('approved_at', [$notice->created_at->copy()->subSeconds(3), $notice->created_at->copy()->addSeconds(3)])
            ->with('payment')->limit(2)->get();

        return $matches->count() === 1 ? $matches->first() : null;
    }

    public function markRead(Request $request): Response
    {
        $data = $request->validate([
            'through' => ['required_without:notification', 'prohibits:notification', 'integer', 'min:1'],
            'notification' => ['required_without:through', 'integer', 'min:1'],
        ]);
        Notification::where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->when(isset($data['notification']),
                fn ($query) => $query->whereKey($data['notification']),
                fn ($query) => $query->where('id', '<=', $data['through']))
            ->update(['is_read' => true]);

        return response()->noContent();
    }
}

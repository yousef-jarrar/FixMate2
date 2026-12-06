<?php

namespace App\Services\Admin;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\Review;
use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class DashboardOverview
{
    public function __construct(private ServiceSuggestions $suggestions) {}

    private const PREVIEW_SIZE = 2;

    public function summary(): array
    {
        $userCounts = User::query()->selectRaw('role, COUNT(*) AS total')->groupBy('role')->pluck('total', 'role');
        $statusCounts = Booking::query()->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')->orderBy('status')->pluck('total', 'status')->map(fn ($count) => (int) $count);
        $bookingChart = $this->bookingChart();
        $statusChart = ['labels' => $statusCounts->keys()->all(), 'values' => $statusCounts->values()->all()];

        return [
            'stats' => [
                'users' => (int) $userCounts->sum(),
                'vendors' => (int) ($userCounts['vendor'] ?? 0),
                'bookings' => (int) $statusCounts->sum(),
                'pendingVendors' => VendorProfile::where('application_status', 'pending')->count(),
                'pendingRefunds' => RefundRequest::where('status', 'pending')->count(),
                'paidAmount' => Payment::where('status', 'paid')->sum(DB::raw('amount + COALESCE(balance_paid_amount, 0)')),
            ],
            'bookingChart' => $bookingChart,
            'pendingServiceRequests' => $this->suggestions->pendingCount(),
            'statusChart' => $statusChart,
        ];
    }

    public function pageData(): array
    {
        return $this->summary() + [
            'latestUsers' => User::query()->latest()->latest('id')->limit(5)->get(['id', 'first_name', 'last_name', 'email', 'role', 'created_at']),
            'latestVendorApplications' => VendorProfile::with('user:id,first_name,last_name')
                ->latest()->latest('id')->limit(5)->get(['id', 'user_id', 'work_type', 'application_status', 'applied_at']),
            'activity' => [
                'reviews' => $this->activityPreview('reviews'),
                'refunds' => $this->activityPreview('refunds'),
            ],
        ];
    }

    public function activity(string $type): Paginator
    {
        $query = $this->activityQuery($type);
        $previewIds = (clone $query)->limit(self::PREVIEW_SIZE)->pluck('id')->all();

        return $query->whereKeyNot($previewIds)->simplePaginate(10);
    }

    private function bookingChart(): array
    {
        $start = today()->toImmutable()->subDays(6);
        $daily = Booking::query()->where('created_at', '>=', $start)->where('created_at', '<', $start->addDays(7))
            ->selectRaw('DATE(created_at) AS day, COUNT(*) AS total')->groupBy('day')->pluck('total', 'day');
        $chart = ['labels' => [], 'values' => []];

        for ($i = 0; $i < 7; $i++) {
            $day = $start->addDays($i);
            $chart['labels'][] = $day->format('m/d');
            $chart['values'][] = (int) ($daily[$day->toDateString()] ?? 0);
        }

        return $chart;
    }

    private function activityPreview(string $type): array
    {
        $rows = $this->activityQuery($type)->limit(self::PREVIEW_SIZE + 1)->get();

        return ['entries' => $rows->take(self::PREVIEW_SIZE), 'hasMore' => $rows->count() > self::PREVIEW_SIZE];
    }

    private function activityQuery(string $type): Builder
    {
        $query = match ($type) {
            'reviews' => Review::select(['id', 'reviewer_id', 'reviewed_user_id', 'rating', 'comment', 'created_at'])
                ->with(['reviewer:id,first_name,last_name', 'reviewedUser:id,first_name,last_name']),
            'refunds' => RefundRequest::select(['id', 'customer_id', 'booking_id', 'reason', 'status', 'created_at'])
                ->with('customer:id,first_name,last_name'),
        };

        return $query->latest()->latest('id');
    }
}

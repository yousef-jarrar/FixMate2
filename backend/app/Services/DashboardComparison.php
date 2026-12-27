<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\RapidRequest;
use App\Models\Review;
use App\Models\WalletTransaction;
use DateTimeImmutable;
use DateTimeInterface;
use DateTimeZone;
use Illuminate\Database\Eloquent\Builder;

class DashboardComparison
{
    private array $areaCodes = [];

    private const AREAS = [
        'JO-AJ' => ['ajloun', 'عجلون'],
        'JO-AM' => ['amman', 'عمان', 'عمّان'],
        'JO-AQ' => ['aqaba', 'العقبة'],
        'JO-BA' => ['balqa', 'al balqa', 'salt', 'البلقاء', 'السلط'],
        'JO-IR' => ['irbid', 'إربد', 'اربد'],
        'JO-JA' => ['jerash', 'جرش'],
        'JO-KA' => ['karak', 'al karak', 'الكرك'],
        'JO-MN' => ["ma'an", 'maan', 'معان'],
        'JO-MD' => ['madaba', 'مادبا', 'مأدبا'],
        'JO-MA' => ['mafraq', 'al mafraq', 'المفرق'],
        'JO-AT' => ['tafilah', 'at tafilah', 'طفيلة', 'الطفيلة'],
        'JO-AZ' => ['zarqa', 'az zarqa', 'الزرقاء'],
    ];

    public function report(int $days, ?int $vendorId = null): array
    {
        $end = today(Booking::SCHEDULE_TIMEZONE)->toImmutable()->addDay();
        $current = $end->subDays($days);
        $previous = $current->subDays($days);
        $from = $previous->utc();
        $to = $end->utc();
        $bookings = Booking::query()->when($vendorId !== null, fn (Builder $query) => $query->forVendor($vendorId));
        $daily = ['all' => []];
        $earnings = ['all' => []];
        $regions = [];
        $wallet = WalletTransaction::query()->when($vendorId !== null, fn (Builder $query) => $query->where('vendor_id', $vendorId))
            ->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->select(['id', 'booking_id', 'amount', 'created_at', 'transaction_type', 'description']);

        if ($vendorId === null) {
            foreach (['paid_at' => 'amount', 'balance_paid_at' => 'balance_paid_amount'] as $timestamp => $amount) {
                $payments = Payment::where('status', 'paid')->where($timestamp, '>=', $from)->where($timestamp, '<', $to)
                    ->select(['id', 'booking_id', $amount, $timestamp])->with('booking:id,visit_area');
                foreach ($payments->lazyById() as $payment) {
                    $this->record($daily, $payment->{$timestamp}, (float) $payment->{$amount}, $payment->booking?->visit_area);
                }
            }
        } else {
            $credits = (clone $wallet)->whereIn('transaction_type', ['payout', 'refund_share', 'credit'])
                ->where('amount', '>', 0)->with('booking:id,visit_area');
            foreach ($credits->lazyById() as $entry) {
                $this->record($daily, $entry->created_at, (float) $entry->amount, $entry->booking?->visit_area);
            }
        }
        $commissions = ['regular' => [], 'rapid_service' => [], 'rapid_fee' => []];
        $payouts = (clone $wallet)->servicePayouts()->with(['booking' => function ($query) use ($vendorId) {
            $query->select(['id', 'visit_area', 'original_price', 'rapid_fee', 'service_commission', 'rapid_commission']);
            if ($vendorId === null) {
                $query->withExists('rapidRequest');
            }
        }]);
        foreach ($payouts->lazyById() as $entry) {
            $booking = $entry->booking;
            $amount = $entry->amount;
            if ($vendorId === null) {
                $parts = $entry->serviceEarnings($booking);
                if (! $parts) {
                    continue;
                }
                $amount = $parts['platform_commission'];
                $key = $booking->rapid_request_exists || $booking->rapid_fee > 0 ? 'rapid_service' : 'regular';
                $this->record($commissions[$key], $entry->created_at, $parts['service_commission'], $booking->visit_area);
                $this->record($commissions['rapid_fee'], $entry->created_at, $parts['fee_commission'], $booking->visit_area);
            }
            $this->record($earnings, $entry->created_at, (float) $amount, $booking?->visit_area);
        }

        $distribution = [];
        foreach ((clone $bookings)->where('booking_date', '>=', $current->toDateString())
            ->where('booking_date', '<', $end->toDateString())->select(['id', 'visit_area', 'status', 'created_at', 'payment_deadline'])->lazyById() as $booking) {
            $area = $this->areaCode($booking->visit_area) ?? 'unassigned';
            $regions[$area] = ($regions[$area] ?? 0) + 1;
            $state = $booking->currentStatus();
            foreach (['all', $area] as $key) {
                $distribution[$key][$state] = ($distribution[$key][$state] ?? 0) + 1;
            }
        }

        return [
            'current_start' => $current->toDateString(),
            'previous_start' => $previous->toDateString(),
            'daily' => $daily,
            'earnings_daily' => $earnings,
            'regions' => $regions,
            'distribution' => $distribution,
            ...($vendorId === null ? [
                'commission_daily' => $commissions,
                'operations' => $this->operations($current->utc(), $to),
                'previous_operations' => $this->operations($from, $current->utc()),
            ] : [
                'performance' => $this->vendorPerformance($vendorId, $from, $to),
            ]),
            'recent' => $bookings->latest()->latest('id')->limit(6)
                ->get(['id', 'service_name', 'booking_date', 'status'])->map(fn (Booking $booking) => [
                    'id' => $booking->id,
                    'service_name' => __($booking->service_name),
                    'booking_date' => $booking->booking_date->toDateString(),
                    'status' => $booking->status,
                ]),
        ];
    }

    private function vendorPerformance(int $vendorId, DateTimeInterface $from, DateTimeInterface $to): array
    {
        $series = [];
        $completed = Booking::forVendor($vendorId)->where('status', 'completed')
            ->where('completed_at', '>=', $from)->where('completed_at', '<', $to);
        foreach ($completed->lazyById(500, 'id') as $booking) {
            $this->increment($series, 'completed', $booking->completed_at, $booking->visit_area);
        }
        $requests = RapidRequest::offeredTo($vendorId)->where('created_at', '>=', $from)->where('created_at', '<', $to);
        foreach ($requests->select(['id', 'area', 'created_at'])->lazyById() as $request) {
            $this->increment($series, 'rapid', $request->created_at, $request->area);
        }
        $reviews = Review::publishedTechnicianReviews()->where('reviewed_user_id', $vendorId)
            ->where('created_at', '>=', $from)->where('created_at', '<', $to)->with('booking:id,visit_area');
        foreach ($reviews->lazyById() as $review) {
            $this->increment($series, 'reviews', $review->created_at, $review->booking?->visit_area);
            $this->increment($series, 'stars', $review->created_at, $review->booking?->visit_area, $review->rating);
        }

        return $series;
    }

    private function increment(array &$series, string $metric, DateTimeInterface $time, ?string $area, int $value = 1): void
    {
        $day = DateTimeImmutable::createFromInterface($time)->setTimezone(new DateTimeZone(Booking::SCHEDULE_TIMEZONE))->format('Y-m-d');
        foreach (['all', $this->areaCode($area) ?? 'unassigned'] as $key) {
            $series[$key][$metric][$day] = ($series[$key][$metric][$day] ?? 0) + $value;
        }
    }

    private function operations(DateTimeInterface $from, DateTimeInterface $to): array
    {
        $empty = ['completed' => 0, 'accepted' => 0, 'expired' => 0, 'open' => 0, 'cancelled' => 0, 'declined' => 0, 'acceptance_seconds' => 0, 'timed_acceptances' => 0];
        $metrics = ['all' => $empty];
        $completed = Booking::query()->where('status', 'completed')->where('completed_at', '>=', $from)
            ->where('completed_at', '<', $to)->select(['id', 'visit_area']);
        foreach ($completed->lazyById() as $booking) {
            $area = $this->areaCode($booking->visit_area) ?? 'unassigned';
            $metrics[$area] ??= $empty;
            $metrics[$area]['completed']++;
            $metrics['all']['completed']++;
        }

        $requests = RapidRequest::query()->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->select(['id', 'area', 'booking_id', 'expires_at', 'created_at', 'cancelled_at', 'declined_at'])
            ->with(['booking' => fn ($query) => $query->withTrashed()->select(['id', 'approved_at'])]);
        foreach ($requests->lazyById() as $request) {
            $area = $this->areaCode($request->area) ?? 'unassigned';
            $metrics[$area] ??= $empty;
            $accepted = $request->booking_id !== null;
            $status = match (true) {
                $accepted => 'accepted',
                $request->cancelled_at !== null => 'cancelled',
                $request->declined_at !== null => 'declined',
                $request->expires_at->isFuture() => 'open',
                default => 'expired',
            };
            $approvedAt = $request->booking?->approved_at;
            $seconds = $approvedAt === null ? null : $approvedAt->getTimestamp() - $request->created_at->getTimestamp();
            foreach (['all', $area] as $key) {
                $metrics[$key][$status]++;
                if ($accepted && $seconds !== null && $seconds >= 0) {
                    $metrics[$key]['acceptance_seconds'] += $seconds;
                    $metrics[$key]['timed_acceptances']++;
                }
            }
        }

        return array_map(static function (array $values): array {
            $decided = $values['accepted'] + $values['expired'];

            return [
                'completed_bookings' => $values['completed'],
                'requests' => array_intersect_key($values, array_flip(['accepted', 'expired', 'open', 'cancelled', 'declined'])),
                'average_acceptance_seconds' => $values['timed_acceptances'] === 0 ? null
                    : (int) round($values['acceptance_seconds'] / $values['timed_acceptances']),
                'expired_share' => $decided === 0 ? null : $values['expired'] / $decided,
            ];
        }, $metrics);
    }

    private function record(array &$series, DateTimeInterface $timestamp, float $amount, ?string $area): void
    {
        $date = DateTimeImmutable::createFromInterface($timestamp)
            ->setTimezone(new DateTimeZone(Booking::SCHEDULE_TIMEZONE))->format('Y-m-d');
        $cents = (int) round($amount * 100);
        $code = $this->areaCode($area) ?? 'unassigned';
        $series['all'][$date] = ($series['all'][$date] ?? 0) + $cents;
        $series[$code][$date] = ($series[$code][$date] ?? 0) + $cents;
    }

    private function areaCode(?string $area): ?string
    {
        $key = $area ?? '';
        if (! array_key_exists($key, $this->areaCodes)) {
            $this->areaCodes[$key] = $this->resolveAreaCode($key);
        }

        return $this->areaCodes[$key];
    }

    private function resolveAreaCode(string $area): ?string
    {
        $parts = array_map($this->normalizeArea(...), preg_split('/[,،\/\-–]+/u', $area));
        foreach ($parts as $part) {
            foreach (self::AREAS as $code => $names) {
                if (in_array($part, array_map($this->normalizeArea(...), $names), true)) {
                    return $code;
                }
            }
        }

        foreach (config('jordan_areas') as [$governorate, $districts]) {
            $names = array_map($this->normalizeArea(...), [...array_keys($districts), ...array_values($districts)]);
            if (array_intersect($parts, $names)) {
                return collect(self::AREAS)->search(fn ($names) => in_array(strtolower($governorate), $names, true)) ?: null;
            }
        }

        return null;
    }

    private function normalizeArea(string $area): string
    {
        return trim(mb_strtolower(strtr(preg_replace('/[\x{064B}-\x{065F}\x{0640}]/u', '', $area), [
            'أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', '’' => "'",
        ])));
    }
}

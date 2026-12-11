<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\ContactMessage;
use App\Models\Notification;
use App\Models\RapidRequest;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\VendorService;
use App\Services\Admin\AdminRequestNotifications;
use App\Services\Admin\RefundReview;
use App\Services\Customer\BookingLifecycle;
use App\Services\Customer\CustomerSchedule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DashboardVolumeSeeder extends Seeder
{
    private const EMAIL_DOMAIN = '@dispatch-demo.fixmate.example';

    private const NAMES = [
        ['أحمد', 'العموش'], ['ليان', 'النعيمات'], ['محمد', 'الخوالدة'],
        ['نور', 'الحسن'], ['سيف', 'الربابعة'], ['رنا', 'الشديفات'],
        ['يزن', 'العمري'], ['هدى', 'الخصاونة'], ['طارق', 'المجالي'],
        ['جنى', 'السعايدة'], ['زياد', 'الفريحات'], ['تالا', 'العتوم'],
    ];

    private const REVIEWS = [
        'وصل الفني بالموعد وفحص العطل قبل بدء الشغل.',
        'شرح تفاصيل الإصلاح والتكلفة بوضوح.',
        'الزيارة كانت مرتبة وترك مكان الشغل نظيف.',
        'خلص الإصلاح ضمن الوقت المتفق عليه.',
    ];

    public function run(BookingLifecycle $lifecycle, RefundReview $refunds, AdminRequestNotifications $notifications): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);

        $password = Hash::make(Str::random(48));
        $vendors = User::query()->where('role', 'vendor')->where('status', 'active')
            ->where(fn (Builder $query) => $query
                ->where('email', 'like', '%@market-demo.fixmate.example')
                ->orWhere('email', 'like', '%@walkthrough.fixmate.example')
                ->orWhere(fn (Builder $rami) => $rami->where('first_name', 'rami')->where('last_name', 'ahmad'))
                ->orWhere(fn (Builder $sami) => $sami->where('first_name', 'sami')->where('last_name', 'odeh')))
            ->with('vendorProfile')->orderBy('id')->get();

        foreach ($vendors as $vendor) {
            DB::transaction(function () use ($vendor, $password, $lifecycle, $refunds, $notifications) {
                User::query()->lockForUpdate()->findOrFail($vendor->id);
                $offers = VendorService::bookable()->where('vendor_id', $vendor->id)
                    ->where('price', '>', 0)->with('service')->orderBy('id')->get();
                $hasAvailability = RecurringAvailability::where('vendor_id', $vendor->id)
                    ->where('is_active', true)->exists();

                if ($offers->isEmpty() || ! $hasAvailability) {
                    return;
                }

                $area = $vendor->vendorProfile?->service_areas[0] ?? $vendor->location;
                $clock = now(Booking::SCHEDULE_TIMEZONE);
                $depositPercent = BookingSetting::depositPercentage() ?? 25;
                $rapidFee = (float) BookingSetting::rapidFee();

                foreach (range(0, 29) as $index) {
                    $customer = $this->customer($vendor, $index, $area, $password, $clock);
                    $anchor = $customer->created_at->copy()->setTimezone(Booking::SCHEDULE_TIMEZONE);
                    $offer = $offers[$index % $offers->count()];
                    $assignedRapid = $index >= 12 && $index < 18;
                    $booking = Booking::withTrashed()->where('customer_id', $customer->id)->oldest('id')->first()
                        ?? $this->booking($vendor, $customer, $offer, $anchor, $index, $depositPercent,
                            $assignedRapid ? $rapidFee : 0, $lifecycle, $refunds);

                    if ($index < 12 || ($assignedRapid && $booking && ! $booking->trashed())) {
                        $this->quickRepair($vendor, $customer, $offer, $anchor, $clock, $index, $rapidFee, $assignedRapid ? $booking : null);
                    }
                    if ($index < 4) {
                        $this->inbox($customer, $anchor, $index, $notifications);
                    }
                }
            }, 3);
        }
    }

    private function customer(User $vendor, int $index, string $area, string $password, Carbon $clock): User
    {
        [$first, $last] = self::NAMES[($vendor->id + $index) % count(self::NAMES)];
        [, $family] = self::NAMES[(intdiv($index, count(self::NAMES)) + $vendor->id) % count(self::NAMES)];

        return User::firstOrCreate(['email' => 'volume-'.$vendor->id.'-'.$index.self::EMAIL_DOMAIN], [
            'first_name' => $first, 'last_name' => $index < 12 ? $last : $family,
            'role' => 'customer', 'status' => 'active', 'location' => $area,
            'phone' => '0000000000', 'password' => $password, 'created_at' => $clock->copy()->utc(),
        ]);
    }

    private function booking(User $vendor, User $customer, VendorService $offer, Carbon $anchor, int $index,
        int $depositPercent, float $rapidFee, BookingLifecycle $lifecycle, RefundReview $refunds): ?Booking
    {
        $future = $index >= 26;
        $offset = match (true) {
            $future => $index - 25,
            $index >= 12 && $index < 18 => -1 - ($index - 12),
            default => -1 - $index * 2,
        };
        $day = $anchor->copy()->startOfDay()->addDays($offset);
        $slot = $this->slot($customer, $offer, $day, $future);
        if ($slot === null) {
            return null;
        }

        [$availabilityId, $visit, $end] = $slot;
        $outcome = match ($index) {
            20, 21 => 'cancelled',
            22 => 'expired',
            23 => 'pending-refund',
            24 => 'accepted-refund',
            25 => 'rejected-refund',
            26, 27 => 'confirmed',
            28 => 'awaiting_payment',
            29 => 'pending',
            default => 'completed',
        };
        $total = round((float) $offer->price + $rapidFee, 2);
        $deposit = round($total * $depositPercent / 100, 2);
        if (str_ends_with($outcome, '-refund') && ($deposit <= 0 || $deposit >= $total)) {
            $outcome = 'completed';
        }
        $created = $future ? $anchor->copy()->subMinutes(3) : $visit->copy()->subMinutes($index >= 12 && $index < 18 ? 40 : 180);
        $approved = in_array($outcome, ['pending', 'expired'], true) ? null : $created->copy()->addMinutes(3);
        $booking = Booking::forceCreate([
            'customer_id' => $customer->id, 'vendor_service_id' => $offer->id, 'availability_id' => $availabilityId,
            'booking_date' => $visit->toDateString(), 'start_time' => $visit->format('H:i:s'), 'end_time' => $end->format('H:i:s'),
            'service_name' => $offer->service->name, 'service_description' => $offer->description ?: $offer->service->description ?: '',
            'original_price' => $total, 'deposit_amount' => $deposit, 'rapid_fee' => $rapidFee,
            'status' => in_array($outcome, ['cancelled', 'completed'], true) || str_ends_with($outcome, '-refund') ? 'confirmed' : $outcome,
            'visit_area' => $customer->location, 'created_at' => $created->copy()->utc(),
            'approved_at' => $approved?->copy()->utc(), 'payment_deadline' => $approved?->copy()->addMinutes(Booking::PAYMENT_MINUTES)->utc(),
        ]);

        $this->recordOutcome($booking, $customer, $vendor, $end, $outcome, $deposit, $total, $index, $lifecycle, $refunds);

        return $booking;
    }

    private function slot(User $customer, VendorService $offer, Carbon $day, bool $future): ?array
    {
        $schedule = app(CustomerSchedule::class);

        for ($attempt = 0; $attempt < 14; $attempt++, $day->addDays($future ? 1 : -1)) {
            $date = $day->toDateString();
            $slots = $future
                ? $schedule->slots($customer, $offer, $date)
                : Carbon::withTestNow($day->copy()->subDay()->utc(), fn () => $schedule->slots($customer, $offer, $date));
            $slot = $slots[0] ?? null;
            if ($slot !== null) {
                return [
                    $slot['availability_id'],
                    $day->copy()->setTimeFromTimeString($slot['start_time']),
                    $day->copy()->setTimeFromTimeString($slot['end_time']),
                ];
            }
        }

        return null;
    }

    private function recordOutcome(Booking $booking, User $customer, User $vendor, Carbon $end, string $outcome, float $deposit,
        float $total, int $index, BookingLifecycle $lifecycle, RefundReview $refunds): void
    {
        if (in_array($outcome, ['pending', 'awaiting_payment', 'expired'], true)) {
            if ($outcome !== 'expired') {
                $approved = $outcome === 'awaiting_payment';
                Notification::forceCreate([
                    'user_id' => $approved ? $customer->id : $vendor->id, 'booking_id' => $booking->id, 'type' => 'booking',
                    'title' => $approved ? 'Booking approved' : 'New booking request', 'message' => $booking->service_name,
                    'created_at' => $booking->created_at,
                ]);
            }

            return;
        }

        $booking->payment()->create([
            'amount' => $deposit, 'payment_method' => 'simulated', 'status' => 'paid',
            'paid_at' => $booking->approved_at->copy()->addMinute(), 'created_at' => $booking->approved_at,
        ]);
        $id = (string) $booking->id;
        if ($outcome === 'confirmed') {
            return;
        }
        if ($outcome === 'cancelled') {
            Carbon::withTestNow($booking->approved_at->copy()->addMinutes(10), fn () => $lifecycle->cancel($customer, $id));

            return;
        }

        Carbon::withTestNow($end->copy()->addMinutes(8)->utc(), function () use ($lifecycle, $refunds, $customer, $vendor, $booking, $id, $outcome, $deposit, $total, $index) {
            $lifecycle->complete($customer, $id);
            $lifecycle->complete($vendor, $id);
            if ($outcome === 'completed') {
                if ($deposit < $total) {
                    $lifecycle->payBalance($customer, $id, round($total - $deposit, 2));
                }

                $lifecycle->review($customer, $id, [
                    'rating' => 4 + ($index % 3 !== 0 ? 1 : 0),
                    'comment' => self::REVIEWS[$index % count(self::REVIEWS)],
                ]);

                return;
            }

            $lifecycle->requestRefund($customer, $id, 'العطل رجع بعد الزيارة، بدي مراجعة مبلغ العربون.');
            if ($outcome !== 'pending-refund') {
                $refunds->decide($booking->refundRequest()->firstOrFail(), ['decision' => Str::before($outcome, '-')]);
            }
        });
    }

    private function quickRepair(User $vendor, User $customer, VendorService $offer, Carbon $anchor, Carbon $clock, int $index,
        float $fee, ?Booking $booking): void
    {
        $profile = $vendor->vendorProfile;
        $latitude = $profile?->base_latitude;
        $longitude = $profile?->base_longitude;
        if ($latitude === null || $longitude === null || RapidRequest::where('customer_id', $customer->id)->exists()) {
            return;
        }

        $offer = $booking?->vendorService ?? $offer;
        $created = $booking?->created_at->copy()
            ?? ($index < 6 ? $clock->copy() : $anchor->copy()->subDays($index - 5));
        $request = RapidRequest::forceCreate([
            'customer_id' => $customer->id, 'service_id' => $offer->service_id, 'booking_id' => $booking?->id,
            'area' => $customer->location, 'latitude' => $latitude, 'longitude' => $longitude,
            'rapid_fee' => $booking?->rapid_fee ?? $fee, 'max_price' => $booking?->original_price ?? (float) $offer->price + $fee + ($index % 4) * 5,
            'created_at' => $created->copy()->utc(), 'expires_at' => $created->copy()->addMinutes(15)->utc(),
        ]);
        $request->offers()->attach($offer->id);

        if ($booking === null && $request->expires_at->isFuture()) {
            Notification::create([
                'user_id' => $vendor->id, 'type' => 'booking',
                'title' => 'Quick repair request #'.$request->id,
                'message' => 'A matching request is available under Quick repairs for '.$request->area.'.',
            ]);
        }
    }

    private function inbox(User $customer, Carbon $anchor, int $index, AdminRequestNotifications $notifications): void
    {
        $subject = ['تغيير موعد الزيارة', 'استفسار عن دفعة العربون', 'إضافة حي جديد للتغطية', 'طريقة متابعة طلب الإصلاح السريع'][$index];
        ContactMessage::firstOrCreate(['sender_id' => $customer->id, 'subject' => $subject], [
            'message' => 'ممكن توضحوا لي الخطوة التالية من حسابي؟',
            'status' => $index < 2 ? 'pending' : 'reviewed',
            'created_at' => $anchor->copy()->subDays($index)->utc(),
            'reviewed_at' => $index < 2 ? null : $anchor->copy()->utc(),
        ]);
        if ($index !== 0) {
            return;
        }

        $application = VendorProfile::firstOrCreate(['user_id' => $customer->id], [
            'work_type' => 'صيانة عامة', 'experience_years' => 3 + $customer->id % 6,
            'bio' => 'خبرة في معاينة أعطال المنازل وتنسيق مواعيد الإصلاح.',
            'nationality' => 'jordanian', 'application_status' => 'pending', 'applied_at' => $anchor->copy()->utc(),
        ]);
        if ($application->wasRecentlyCreated) {
            $notifications->send('vendor_application', $application->id, 'New technician application awaiting review',
                $customer->first_name.' '.$customer->last_name);
        }
    }
}

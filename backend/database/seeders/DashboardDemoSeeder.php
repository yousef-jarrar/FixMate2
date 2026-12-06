<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\ContactMessage;
use App\Models\RapidRequest;
use App\Models\RecurringAvailability;
use App\Models\Review;
use App\Models\User;
use App\Models\VendorService;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DashboardDemoSeeder extends Seeder
{
    private const DEMO_DOMAIN = '@market-demo.fixmate.example';

    public function run(): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);

        $this->call(MarketplaceDemoSeeder::class);
        $vendors = User::where('role', 'vendor')->where('email', 'like', '%'.self::DEMO_DOMAIN)
            ->with('vendorProfile')->orderBy('id')->get();

        DB::transaction(function () use ($vendors) {
            foreach ($vendors as $index => $vendor) {
                $offers = VendorService::bookable()->where('vendor_id', $vendor->id)->with('service')->orderBy('id')->limit(2)->get();
                if ($offers->isEmpty() || ! $vendor->vendorProfile?->base_latitude) {
                    continue;
                }

                $key = Str::before($vendor->email, '@');
                $customer = User::firstOrCreate(['email' => 'customer.'.$key.self::DEMO_DOMAIN], [
                    'first_name' => 'عميل تجريبي', 'last_name' => $vendor->last_name,
                    'role' => 'customer', 'status' => 'active', 'location' => $vendor->location,
                    'phone' => '0000000000', 'password' => Str::random(48),
                ]);

                $anchor = $customer->created_at->copy()->setTimezone(Booking::SCHEDULE_TIMEZONE)->startOfDay();
                foreach ([
                    [-12 - $index % 7, 'completed'], [-8 - $index % 3, 'completed'],
                    [-6 + $index % 4, 'completed'], [-2, 'in_progress'],
                    [1, 'confirmed'], [3, 'awaiting_payment'], [5, 'pending'],
                ] as $scenario => [$offset, $status]) {
                    $offer = $offers[$scenario % $offers->count()];
                    $this->booking($customer, $offer, $anchor->copy()->addDays($offset)->setTime(10 + $scenario, 0), $status, $index);
                }

                $this->rapidRequest($customer, $offers->first());
                ContactMessage::firstOrCreate(['sender_id' => $customer->id, 'subject' => 'استفسار تجريبي عن الحجز'], [
                    'message' => 'هل أقدر أعدل تفاصيل الزيارة بعد تأكيد الحجز؟',
                    'status' => $index % 3 === 0 ? 'pending' : 'reviewed',
                    'reviewed_at' => $index % 3 === 0 ? null : now(),
                ]);
            }
        }, 3);
    }

    private function booking(User $customer, VendorService $offer, Carbon $visit, string $status, int $index): void
    {
        $key = [
            'customer_id' => $customer->id, 'vendor_service_id' => $offer->id,
            'booking_date' => $visit->toDateString(), 'start_time' => $visit->format('H:i:s'),
        ];
        if (Booking::withTrashed()->where($key)->exists()) {
            return;
        }

        $slot = RecurringAvailability::where('vendor_id', $offer->vendor_id)->where('day_of_week', $visit->dayOfWeek)
            ->where('is_active', true)->firstOrFail();
        $ends = $visit->copy()->addMinutes($offer->durationMinutes());
        $scheduled = in_array($status, ['pending', 'awaiting_payment', 'confirmed'], true);
        $created = $scheduled ? now()->subMinutes(4) : $visit->copy()->subDay()->utc();
        $approved = $status === 'pending' ? null : $created->copy()->addMinute();
        $paid = in_array($status, ['confirmed', 'completed', 'in_progress'], true);
        $deposit = BookingSetting::depositForPrice($offer->price) ?? round((float) $offer->price / 4, 2);
        if ($status === 'in_progress' && $deposit >= (float) $offer->price) {
            $status = 'completed';
        }
        $confirmedAt = in_array($status, ['completed', 'in_progress'], true) ? $ends->copy()->utc() : null;
        $booking = Booking::forceCreate($key + [
            'availability_id' => $slot->id, 'end_time' => $ends->format('H:i:s'),
            'service_name' => $offer->service->name, 'service_description' => $offer->service->description,
            'original_price' => $offer->price, 'visit_area' => $customer->location,
            'status' => $status === 'completed' ? 'in_progress' : $status,
            'deposit_amount' => $paid ? $deposit : null, 'created_at' => $created,
            'approved_at' => $approved, 'payment_deadline' => $approved?->copy()->addMinutes(Booking::PAYMENT_MINUTES),
            'customer_completed_at' => $confirmedAt,
            'vendor_completed_at' => $status === 'completed' && $deposit >= (float) $offer->price ? null : $confirmedAt,
        ]);

        if ($paid) {
            $booking->payment()->create(['amount' => $deposit, 'payment_method' => 'simulated', 'status' => 'paid', 'paid_at' => $approved->copy()->addMinute()]);
        }
        if ($status === 'completed') {
            Carbon::withTestNow($confirmedAt->copy()->addMinutes(8), function () use ($booking, $offer, $customer, $index, $deposit) {
                $lifecycle = app(BookingLifecycle::class);
                $balance = round((float) $offer->price - $deposit, 2);
                if ($balance > 0) {
                    $lifecycle->payBalance($customer, (string) $booking->id, $balance);
                } else {
                    $lifecycle->complete($offer->vendor, (string) $booking->id);
                }
                Review::create([
                    'booking_id' => $booking->id, 'reviewer_id' => $customer->id,
                    'reviewed_user_id' => $offer->vendor_id, 'rating' => $index % 3 === 0 ? 4 : 5,
                    'comment' => 'وصل الفني في الموعد وشرح نتيجة الإصلاح.',
                    'is_active' => true,
                ]);
            });
        }
    }

    private function rapidRequest(User $customer, VendorService $offer): void
    {
        $profile = $offer->vendor->vendorProfile;
        $fee = BookingSetting::rapidFee();
        $request = RapidRequest::firstOrCreate(['customer_id' => $customer->id, 'service_id' => $offer->service_id], [
            'area' => $customer->location, 'latitude' => $profile->base_latitude, 'longitude' => $profile->base_longitude,
            'max_price' => (float) $offer->price + (float) $fee, 'rapid_fee' => $fee, 'expires_at' => now()->addMinutes(15),
        ]);
        $request->offers()->syncWithoutDetaching([$offer->id]);
    }
}

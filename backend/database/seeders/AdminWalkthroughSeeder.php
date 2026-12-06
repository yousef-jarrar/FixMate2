<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Category;
use App\Models\ContactMessage;
use App\Models\Payment;
use App\Models\RecurringAvailability;
use App\Models\RefundRequest;
use App\Models\Review;
use App\Models\Service;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\VendorService;
use App\Models\WalletTransaction;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class AdminWalkthroughSeeder extends Seeder
{
    use WithoutModelEvents;

    private const DOMAIN = 'walkthrough.fixmate.example';

    private const LOCK = 'fixmat2_dev.admin_walkthrough';

    private const EVIDENCE = 'booking-evidence/admin-walkthrough-sample.txt';

    public function run(): void
    {
        $connection = DB::connection();
        $this->verifyTarget();

        if ((int) $connection->scalar('SELECT GET_LOCK(?, 10)', [self::LOCK]) !== 1) {
            throw new RuntimeException('The walkthrough seeder is already running.');
        }

        try {
            $connection->transaction(fn () => $this->seedWalkthrough());
            $disk = Storage::disk('local');
            if (! $disk->fileExists(self::EVIDENCE) && ! $disk->put(self::EVIDENCE, "FixMate walkthrough: synthetic evidence.\nThe customer reported a recurring leak after the visit.\n")) {
                throw new RuntimeException('Could not write the private walkthrough evidence.');
            }
        } finally {
            $connection->scalar('SELECT RELEASE_LOCK(?)', [self::LOCK]);
        }
    }

    private function verifyTarget(): void
    {
        $connection = DB::connection();
        if (! app()->environment('local')
            || $connection->getDriverName() !== 'mysql'
            || $connection->getDatabaseName() !== 'fixmat2_dev'
            || $connection->getConfig('host') !== '127.0.0.1'
            || (int) $connection->getConfig('port') !== 3306) {
            throw new RuntimeException('The walkthrough seeder requires the local fixmat2_dev schema on XAMPP.');
        }

        $target = $connection->selectOne('SELECT DATABASE() AS db, CURRENT_USER() AS db_account, VERSION() AS engine');
        if ($target->db !== 'fixmat2_dev'
            || $target->db_account !== 'fixmat2_dev@127.0.0.1'
            || ! str_contains($target->engine, 'MariaDB')) {
            throw new RuntimeException('The connected database does not match the FixMat2 development schema.');
        }
    }

    private function seedWalkthrough(): void
    {
        $sami = $this->person('sami.haddad', 'Sami', 'Haddad', 'vendor', 'male', 'Shmeisani');
        $maya = $this->person('maya.nasser', 'Maya', 'Nasser', 'vendor', 'female', 'Khalda');
        $karim = $this->person('karim.mansour', 'Karim', 'Mansour', 'vendor', 'male', 'Tlaa Al-Ali');
        $lina = $this->person('lina.jaber', 'Lina', 'Jaber', 'customer', 'female', 'Abdoun');
        $ramez = $this->person('ramez.khatib', 'Ramez', 'Khatib', 'customer', 'male', 'Shmeisani');
        $dana = $this->person('dana.saleh', 'Dana', 'Saleh', 'customer', 'female', 'Khalda');
        $hani = $this->person('hani.yousef', 'Hani', 'Yousef', 'customer', 'male', 'Jabal Amman');
        $noor = $this->person('noor.odeh', 'Noor', 'Odeh', 'customer', 'female', 'Sweifieh');
        $salma = $this->person('salma.qasem', 'Salma', 'Qasem', 'customer', 'female', 'Marj Al-Hamam', 'inactive');
        $anchor = $sami->created_at->copy()->addDays(30)->startOfDay();

        $this->application($sami, 'سباكة', 8, 'approved', $anchor->copy()->subDays(24), '0000000101');
        $this->application($maya, 'كهرباء', 6, 'approved', $anchor->copy()->subDays(22), '0000000102');
        $this->application($karim, 'نجارة', 11, 'approved', $anchor->copy()->subDays(28), '0000000103');
        $this->application($hani, 'صيانة مكيفات', 4, 'pending', $anchor->copy()->subDay(), '0000000104');
        $this->application($noor, 'نجارة', 3, 'rejected', $anchor->copy()->subDays(5), '0000000105');

        $plumbing = $this->category('صيانة المياه المنزلية', 'إصلاح تسربات المياه وتجهيزات المطابخ والحمامات.', 'plumbing');
        $electrical = $this->category('سلامة الكهرباء المنزلية', 'فحص الدوائر وإصلاح الأعطال الكهربائية المنزلية.', 'electrical');
        $carpentry = $this->category('إصلاح الأبواب والأثاث', 'صيانة الأبواب والمفصلات والأثاث الخشبي.', 'carpentry');
        $cooling = $this->category('العناية بالتكييف المنزلي', 'تنظيف وفحص وحدات التكييف المنزلية.', 'maintenance');

        $leak = $this->offer($sami, $plumbing, 'فحص تسرب المغسلة', 'فحص الوصلات وإصلاح تسرب المغسلة.', 60, 60, 'active', $anchor);
        $outlet = $this->offer($maya, $electrical, 'فحص المقابس والقواطع', 'فحص المقابس والقواطع وتحديد الأعطال.', 100, 90, 'active', $anchor);
        $door = $this->offer($karim, $carpentry, 'ضبط مفصلات الباب', 'ضبط المفصلات ومعالجة احتكاك الباب.', 80, 60, 'active', $anchor);
        $this->offer($sami, $plumbing, 'تركيب فلتر مياه تحت المغسلة', 'تركيب الفلتر وفحص إحكام الوصلات.', 48, 60, 'pending', $anchor);
        $this->offer($maya, $cooling, 'فحص التغذية الكهربائية للمكيف', 'فحص العازل الكهربائي ومصدر التغذية.', 45, 60, 'rejected', $anchor);

        // Dates are fixed on the first run and anchored to the walkthrough's first account.
        // The final three values are days from the anchor, an hour, and an optional payment outcome.
        $this->booking($lina, $leak, 'objection_pending', -1, 9, $anchor, 'pending-refund');
        $this->booking($ramez, $outlet, 'refunded', -3, 10, $anchor, 'accepted-refund');
        $this->booking($dana, $door, 'completed', -4, 11, $anchor, 'rejected-refund');
        $this->booking($lina, $door, 'completed', -5, 10, $anchor, 'completed');
        $this->booking($dana, $leak, 'cancelled', 2, 10, $anchor, 'cancelled-refund');
        $this->booking($ramez, $door, 'cancelled', -1, 12, $anchor, 'cancelled-late');
        $this->booking($salma, $leak, 'cancelled', -2, 11, $anchor);
        $this->booking($ramez, $leak, 'confirmed', 1, 9, $anchor, 'paid');
        $this->booking($dana, $outlet, 'awaiting_payment', 3, 14, $anchor);
        $this->booking($lina, $outlet, 'pending', 4, 12, $anchor);
        $this->booking($salma, $door, 'rejected', 5, 11, $anchor);
        $this->booking($dana, $door, 'expired', -1, 15, $anchor, 'failed');

        foreach ([
            [$lina, 'Visit time confirmation', 'Could you confirm the arrival window for the follow-up visit?', 'pending', 0],
            [$ramez, 'Copy of deposit receipt', 'Please send me the receipt for the electrical inspection deposit.', 'reviewed', 3],
            [$karim, 'Service area update', 'Can my profile include both Khalda and Tlaa Al-Ali?', 'pending', 1],
            [$dana, 'Thank you for the repair', 'The door closes smoothly now. Thank you for coordinating the visit.', 'reviewed', 4],
        ] as [$sender, $subject, $message, $status, $days]) {
            $sentAt = $anchor->copy()->subDays($days)->setTime(8, 30);
            ContactMessage::firstOrCreate(['sender_id' => $sender->id, 'subject' => $subject], [
                'message' => $message,
                'status' => $status,
                'created_at' => $sentAt,
                'reviewed_at' => $status === 'reviewed' ? $sentAt->copy()->addHours(2) : null,
            ]);
        }
    }

    private function person(string $key, string $first, string $last, string $role, string $gender, string $area, string $status = 'active'): User
    {
        return User::firstOrCreate(['email' => $key.'@'.self::DOMAIN], [
            'first_name' => $first,
            'last_name' => $last,
            'role' => $role,
            'status' => $status,
            'gender' => $gender,
            'location' => $area.', Amman',
            'phone' => '0000000000',
            'password' => Str::random(48),
            'created_at' => now()->subDays(30),
        ]);
    }

    private function application(User $person, string $workType, int $years, string $status, Carbon $submittedAt, string $number): void
    {
        VendorProfile::firstOrCreate(['user_id' => $person->id], [
            'work_type' => $workType,
            'experience_years' => $years,
            'bio' => 'Residential maintenance, scheduled visits, and clear estimates. / صيانة منزلية وزيارات مجدولة وتقديرات واضحة.',
            'nationality' => 'jordanian',
            'national_number' => $number,
            'application_status' => $status,
            'applied_at' => $submittedAt->copy()->setTime(11, 0),
            'rejection_reason' => $status === 'rejected' ? 'The application did not include enough detail about prior work.' : null,
        ]);
    }

    private function category(string $name, string $description, string $image): Category
    {
        return Category::firstOrCreate(['name' => $name], [
            'description' => $description,
            'image' => 'assets/demo/directory/category-'.$image.'.jpg',
        ]);
    }

    private function offer(User $vendor, Category $category, string $name, string $description, int $price, int $duration, string $status, Carbon $anchor): VendorService
    {
        $suggested = $status !== 'active';
        $reason = $status === 'rejected' ? 'The service scope needs a clearer inspection and safety checklist.' : null;
        $service = Service::firstOrCreate(['name' => $name, 'category_id' => $category->id, 'suggested_by' => $suggested ? $vendor->id : null], [
            'description' => $description,
            'image' => $category->image,
            'approval_status' => $suggested ? $status : 'approved',
            'rejection_reason' => $reason,
            'is_active' => $status !== 'rejected',
            'created_at' => $anchor->copy()->subDays(10),
        ]);

        return VendorService::firstOrCreate(['vendor_id' => $vendor->id, 'service_id' => $service->id], [
            'description' => $description,
            'price' => $price,
            'image' => $category->image,
            'duration_minutes' => $duration,
            'status' => $status,
            'rejection_reason' => $reason,
            'created_at' => $anchor->copy()->subDays(8),
        ]);
    }

    private function booking(User $customer, VendorService $offer, string $status, int $days, int $hour, Carbon $anchor, ?string $outcome = null): void
    {
        $visit = $anchor->copy()->addDays($days)->setTime($hour, 0);
        $start = $visit->format('H:i:s');
        $end = $visit->copy()->addMinutes($offer->duration_minutes)->format('H:i:s');
        $key = [
            'customer_id' => $customer->id,
            'vendor_service_id' => $offer->id,
            'booking_date' => $visit->toDateString(),
            'start_time' => $start,
        ];
        if (Booking::withTrashed()->where($key)->exists()) {
            return;
        }

        $slot = [
            'vendor_id' => $offer->vendor_id,
            'day_of_week' => $visit->dayOfWeek,
            'start_time' => $start,
            'end_time' => $end,
        ];
        $availability = RecurringAvailability::where($slot)->first()
            ?? RecurringAvailability::forceCreate($slot + ['is_active' => true]);

        $created = $visit->copy()->subDays(2);
        if ($created->gte($anchor)) {
            $created = $anchor->copy()->subHours(max(2, 13 - $hour + $days));
        }
        $approved = $created->copy()->addHour();
        $price = (int) $offer->price;
        $deposit = intdiv($price, 4);
        $completed = in_array($status, ['completed', 'objection_pending', 'refunded'], true) ? $visit->copy()->addMinutes($offer->duration_minutes) : null;
        $cancelled = $status === 'cancelled' ? ($outcome === 'cancelled-late' ? $visit->copy()->subMinutes(30) : $created->copy()->addHours(2)) : null;

        $booking = Booking::create($key + [
            'availability_id' => $availability->id,
            'end_time' => $end,
            'service_name' => $offer->service->name,
            'service_description' => $offer->service->description,
            'original_price' => $price,
            'deposit_amount' => $deposit,
            'status' => $status,
            'visit_area' => $customer->location,
            'created_at' => $created,
            'approved_at' => in_array($status, ['pending', 'rejected'], true) || ($cancelled && $outcome === null) ? null : $approved,
            'payment_deadline' => $outcome || $status === 'awaiting_payment' ? $approved->copy()->addHours(2) : null,
            'completed_at' => $completed,
            'customer_completed_at' => $completed,
            'vendor_completed_at' => $completed,
            'objection_deadline' => $completed?->copy()->addDay(),
            'cancelled_at' => $cancelled,
            'cancelled_by' => $cancelled ? $customer->id : null,
            'cancellation_penalty' => $outcome === 'cancelled-late' ? $deposit : 0,
            'cancellation_refund_amount' => $outcome === 'cancelled-refund' ? $deposit : ($cancelled ? 0 : null),
            'cancellation_platform_share' => $cancelled ? 0 : null,
        ]);

        if ($outcome !== null) {
            $this->paymentHistory($booking, $offer, $outcome, $approved->copy()->addMinutes(15), $price, $deposit, $completed);
        }
    }

    private function paymentHistory(Booking $booking, VendorService $offer, string $outcome, Carbon $paidAt, int $price, int $deposit, ?Carbon $completed): void
    {
        $paymentStatus = match ($outcome) {
            'accepted-refund', 'cancelled-refund' => 'refunded',
            'failed' => 'failed',
            default => 'paid',
        };
        Payment::create([
            'booking_id' => $booking->id,
            'amount' => $outcome === 'completed' ? $price : $deposit,
            'payment_method' => 'simulated',
            'status' => $paymentStatus,
            'paid_at' => $outcome === 'failed' ? null : $paidAt,
            'balance_paid_amount' => $outcome === 'completed' ? $price - $deposit : null,
            'balance_paid_at' => $outcome === 'completed' ? $completed : null,
            'created_at' => $paidAt,
        ]);

        if (str_ends_with($outcome, '-refund') && $outcome !== 'cancelled-refund') {
            $refundStatus = strstr($outcome, '-', true);
            RefundRequest::create([
                'booking_id' => $booking->id,
                'customer_id' => $booking->customer_id,
                'reason' => match ($refundStatus) {
                    'pending' => 'The leak returned after the visit. Please review the repair.',
                    'accepted' => 'One outlet still failed after inspection.',
                    default => 'The customer disputed the alignment of the repaired door.',
                },
                'status' => $refundStatus,
                'evidence_path' => $refundStatus === 'pending' ? self::EVIDENCE : null,
                'refund_amount' => $refundStatus === 'accepted' ? round($deposit * 0.70, 2) : null,
                'created_at' => $completed->copy()->addHour(),
                'reviewed_at' => $refundStatus !== 'pending' ? $completed->copy()->addHours(8) : null,
            ]);
        }

        [$type, $amount, $description] = match ($outcome) {
            'accepted-refund' => ['refund_share', round($deposit * 0.15, 2), 'حصة مقدم الخدمة بعد قبول الاعتراض'],
            'rejected-refund' => ['payout', round($deposit * 0.85, 2), 'تحرير مستحقات مقدم الخدمة بعد رفض الاعتراض'],
            'completed' => ['credit', $price, 'تحرير مبلغ الحجز بعد مرور 24 ساعة'],
            'cancelled-late' => ['refund_share', $deposit, 'Provider share from late customer cancellation'],
            default => [null, null, null],
        };
        if ($type !== null) {
            WalletTransaction::create([
                'vendor_id' => $offer->vendor_id,
                'booking_id' => $booking->id,
                'transaction_type' => $type,
                'amount' => $amount,
                'description' => $description,
                'created_at' => match ($outcome) {
                    'completed' => $completed->copy()->addDay(),
                    'cancelled-late' => $booking->cancelled_at,
                    default => $completed->copy()->addHours(8),
                },
            ]);
        }

        if ($outcome === 'completed' || $outcome === 'rejected-refund') {
            Review::create([
                'booking_id' => $booking->id,
                'reviewer_id' => $booking->customer_id,
                'reviewed_user_id' => $offer->vendor_id,
                'rating' => $outcome === 'completed' ? 5 : 3,
                'comment' => $outcome === 'completed' ? 'Arrived on time and left the door closing smoothly.' : 'The repair held, but the alignment took a second adjustment.',
                'is_active' => $outcome === 'completed',
                'created_at' => $completed->copy()->addHours(2),
            ]);
        }
    }
}

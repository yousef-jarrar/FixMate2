<?php

namespace App\Services\Admin;

use App\Models\Notification;
use App\Models\RefundRequest;
use App\Models\WalletTransaction;
use App\Services\PrivateDocuments;
use App\Support\LocalizedSearch;
use Illuminate\Support\Facades\DB;

class RefundReview
{
    private const CUSTOMER_REFUND_SHARE = 0.70;

    private const TECHNICIAN_REFUND_SHARE = 0.15;

    private const TECHNICIAN_PAYOUT_SHARE = 0.85;

    public function __construct(private PrivateDocuments $documents) {}

    public function pageData(array $data): array
    {
        $search = trim($data['search'] ?? '');

        $query = RefundRequest::query()
            ->with([
                'customer',
                'booking.vendorService.vendor',
                'booking.vendorService.service',
                'booking.payment',
            ]);

        if (preg_match('/\A#([0-9]+)\z/', $search, $exactRefund)) {
            $query->whereKey((int) $exactRefund[1]);
        } elseif ($search !== '') {
            $labels = new LocalizedSearch($search);
            $query->where(function ($q) use ($search, $labels) {
                $q->whereHas('booking', function ($booking) use ($search, $labels) {
                    $labels->where($booking, 'service_name')
                        ->orWhereHas('vendorService.vendor', function ($vendor) use ($search) {
                            $vendor->where('first_name', 'like', "%{$search}%")
                                ->orWhere('last_name', 'like', "%{$search}%");
                        });
                })
                    ->orWhereHas('customer', function ($customer) use ($search) {
                        $customer->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%");
                    });

                if (ctype_digit($search)) {
                    $q->orWhere('id', (int) $search)
                        ->orWhere('booking_id', (int) $search);
                }
            });
        }

        if (! empty($data['status'])) {
            $query->where('status', $data['status']);
        }

        $refunds = $query
            ->orderByRaw("
                CASE
                    WHEN status = 'pending' THEN 0
                    ELSE 1
                END
            ")
            ->latest('created_at')
            ->latest('id')
            ->paginate(6)
            ->appends($data);

        $counts = RefundRequest::query()
            ->selectRaw('COUNT(*) AS total')
            ->selectRaw("SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending")
            ->selectRaw("SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted")
            ->selectRaw("SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected")
            ->first();

        $stats = [
            'total' => (int) ($counts->total ?? 0),
            'pending' => (int) ($counts->pending ?? 0),
            'accepted' => (int) ($counts->accepted ?? 0),
            'rejected' => (int) ($counts->rejected ?? 0),
        ];

        return compact('refunds', 'stats') + ['availableEvidence' => $refunds->getCollection()->mapWithKeys(fn (RefundRequest $refund) => [$refund->id => $this->documents->exists($refund->evidence_path, 'booking-evidence')])];
    }

    public function settlementPreview(RefundRequest $refund): array
    {
        $amount = (float) ($refund->booking?->payment?->amount ?? $refund->booking?->original_price ?? 0);

        return [
            'base' => $amount,
            'customer' => $refund->is_no_show ? $amount : round($amount * self::CUSTOMER_REFUND_SHARE, 2),
            'technician_on_approval' => $refund->is_no_show ? null : round($amount * self::TECHNICIAN_REFUND_SHARE, 2),
            'technician_on_rejection' => $refund->is_no_show ? null : round($amount * self::TECHNICIAN_PAYOUT_SHARE, 2),
            'platform' => $refund->is_no_show ? null : round($amount * (1 - self::TECHNICIAN_PAYOUT_SHARE), 2),
        ];
    }

    public function decide(RefundRequest $refund, array $data): string
    {
        DB::transaction(function () use ($refund, $data) {
            $current = RefundRequest::query()
                ->lockForUpdate()
                ->findOrFail($refund->id);

            abort_unless($current->status === 'pending', 409);

            $booking = $current->booking()
                ->lockForUpdate()
                ->firstOrFail();

            $offer = $booking->vendorService;

            abort_unless($offer !== null, 409);

            $vendorId = $offer->vendor_id;
            $payment = $booking->payment()->lockForUpdate()->first();
            abort_unless($payment?->status === 'paid', 409);
            $amount = (float) $payment->amount;

            abort_unless(
                $booking->completed_at !== null || $booking->status === 'objection_pending',
                409
            );

            $accepted = $data['decision'] === 'accepted';

            $hasPayout = WalletTransaction::query()
                ->where('booking_id', $booking->id)
                ->where('vendor_id', $vendorId)
                ->whereIn('transaction_type', [
                    'payout',
                    'refund_share',
                    'credit',
                ])
                ->exists();

            abort_if($hasPayout, 409);

            if ($current->is_no_show) {
                $current->update([
                    'status' => $data['decision'],
                    'reviewed_at' => now(),
                    'refund_amount' => $accepted ? $amount : null,
                ]);
                if ($accepted) {
                    $payment->update(['status' => 'refunded']);
                }
                $booking->update(['status' => $accepted ? 'refunded' : 'confirmed']);
                foreach ([$booking->customer_id, $vendorId] as $userId) {
                    Notification::create([
                        'user_id' => $userId,
                        'type' => 'refund',
                        'title' => 'قرار بلاغ عدم الحضور',
                        'message' => $accepted ? 'تم قبول البلاغ واعتماد رد كامل العربون.' : 'تم رفض البلاغ ويظل الحجز مؤكدًا.',
                    ]);
                }

                return;
            }

            $current->update([
                'status' => $data['decision'],
                'reviewed_at' => now(),
                'refund_amount' => $accepted ? round($amount * self::CUSTOMER_REFUND_SHARE, 2) : null,
            ]);

            if ($accepted) {
                $payment->update(['status' => 'refunded']);

                WalletTransaction::create([
                    'vendor_id' => $vendorId,
                    'booking_id' => $booking->id,
                    'transaction_type' => 'refund_share',
                    'amount' => round($amount * self::TECHNICIAN_REFUND_SHARE, 2),
                    'description' => 'حصة مقدم الخدمة بعد قبول الاعتراض',
                ]);

                $booking->update([
                    'status' => 'refunded',
                ]);
            } else {

                WalletTransaction::create([
                    'vendor_id' => $vendorId,
                    'booking_id' => $booking->id,
                    'transaction_type' => 'payout',
                    'amount' => round($amount * self::TECHNICIAN_PAYOUT_SHARE, 2),
                    'description' => 'تحرير مستحقات مقدم الخدمة بعد رفض الاعتراض',
                ]);

                $booking->update([
                    'status' => 'completed',
                    'completed_at' => $booking->completed_at ?? now(),
                ]);
            }

            Notification::create([
                'user_id' => $current->customer_id,
                'title' => $accepted
                    ? 'تم قبول طلب الاسترداد'
                    : 'تم رفض طلب الاسترداد',
                'message' => $accepted
                    ? 'تم قبول اعتراضك على الحجز رقم '
                        .$booking->id
                        .'، ونسبة الاسترداد 70%.'
                    : 'تم رفض اعتراضك على الحجز رقم '
                        .$booking->id.'.',
                'type' => 'refund',
            ]);

            Notification::create([
                'user_id' => $vendorId,
                'title' => $accepted
                    ? 'تم قبول اعتراض العميل'
                    : 'تم رفض اعتراض العميل',
                'message' => $accepted
                    ? 'تم اعتماد حصة 15% لك من الحجز رقم '
                        .$booking->id.'.'
                    : 'تم اعتماد مستحقاتك بنسبة 85% من الحجز رقم '
                        .$booking->id.'.',
                'type' => 'refund',
            ]);
        }, 3);

        return __($data['decision'] === 'accepted' ? 'تم قبول طلب الاسترداد.' : 'تم رفض طلب الاسترداد.');
    }
}

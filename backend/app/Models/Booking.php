<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Booking extends Model
{
    use SoftDeletes;

    public const SCHEDULE_TIMEZONE = 'Asia/Amman';

    public const RESPONSE_MINUTES = 15;

    public const PAYMENT_MINUTES = 30;

    protected $fillable = ['status', 'completed_at'];

    protected $hidden = ['visit_latitude', 'visit_longitude', 'visit_notes', 'replacement_summary'];

    protected function casts(): array
    {
        return [
            'booking_date' => 'date',
            'approved_at' => 'datetime',
            'payment_deadline' => 'datetime',
            'customer_completed_at' => 'datetime',
            'vendor_completed_at' => 'datetime',
            'completed_at' => 'datetime',
            'objection_deadline' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function vendorService(): BelongsTo
    {
        return $this->belongsTo(VendorService::class);
    }

    public function scopeForVendor(Builder $query, int $vendorId): Builder
    {
        return $query->whereHas('vendorService', fn (Builder $offers) => $offers->where('vendor_id', $vendorId));
    }

    public function scopeForParticipants(Builder $query, array $participantIds): Builder
    {
        return $query->where(fn (Builder $bookings) => $bookings->whereIn('customer_id', $participantIds)
            ->orWhereHas('vendorService', fn (Builder $offers) => $offers->whereIn('vendor_id', $participantIds)));
    }

    public function scopeBlockingSlot(Builder $query): Builder
    {
        return $query->where(fn (Builder $bookings) => $bookings
            ->whereIn('status', ['confirmed', 'paid', 'in_progress', 'completed', 'objection_pending'])
            ->orWhere(fn (Builder $pending) => $pending->where('status', 'pending')
                ->where(fn (Builder $sent) => $sent->whereNull('created_at')->orWhere('created_at', '>', now()->subMinutes(self::RESPONSE_MINUTES))))
            ->orWhere(fn (Builder $unpaid) => $unpaid->whereIn('status', ['approved', 'awaiting_payment'])
                ->where(fn (Builder $deadline) => $deadline->whereNull('payment_deadline')->orWhere('payment_deadline', '>', now()))));
    }

    public function cancelledByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function wasCancelledByTechnician(): bool
    {
        return $this->status === 'cancelled' && $this->cancelled_by !== null
            && (int) $this->cancelled_by === (int) $this->vendorService?->vendor_id;
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    public function canConfirmCompletion(bool $vendor): bool
    {
        return in_array($this->status, ['paid', 'confirmed', 'in_progress'], true)
            && ($vendor ? $this->vendor_completed_at : $this->customer_completed_at) === null
            && $this->payment?->status === 'paid';
    }

    public function canMessageParticipant(): bool
    {
        return $this->payment?->status === 'paid'
            && in_array($this->participantStatus(), ['paid', 'confirmed', 'in_progress', 'awaiting_balance'], true)
            && ! ($this->vendor_completed_at && $this->customer_completed_at && $this->isFullyPaid());
    }

    public function canShareParticipantPhone(): bool
    {
        return $this->canMessageParticipant() && $this->participantStatus() !== 'awaiting_balance';
    }

    public function canPayBalance(): bool
    {
        return in_array($this->status, ['in_progress', 'completed'], true)
            && $this->vendor_completed_at !== null && $this->customer_completed_at !== null
            && $this->payment?->status === 'paid' && $this->payment->balance_paid_at === null
            && $this->remainingAmount() > 0
            && ! $this->refundRequest()->where('status', '!=', 'rejected')->exists();
    }

    public function canRequestRefund(): bool
    {
        return $this->status === 'in_progress'
            && in_array($this->payment?->payment_method, ['simulated', 'stripe_test'], true)
            && $this->canPayBalance()
            && ($this->objection_deadline === null || $this->objection_deadline->isFuture());
    }

    public function isFullyPaid(): bool
    {
        return $this->payment?->status === 'paid' && $this->remainingAmount() === 0.0;
    }

    public function listedPaymentStatus(): string
    {
        $paymentStatus = $this->payment?->status;
        if ($paymentStatus !== 'paid') {
            return $paymentStatus ?? ($this->isAwaitingDeposit() ? 'awaiting_deposit' : 'unrecorded');
        }
        if ($this->isFullyPaid()) {
            return 'paid_in_full';
        }

        return $this->participantStatus() === 'awaiting_balance' ? 'awaiting_balance' : 'deposit_paid';
    }

    public function participantStatus(): string
    {
        $status = $this->currentStatus();
        if (($status === 'completed' || ($status === 'in_progress' && $this->vendor_completed_at && $this->customer_completed_at))
            && ! $this->isFullyPaid()) {
            return 'awaiting_balance';
        }

        return $status;
    }

    public function remainingAmount(): float
    {
        return max(0, round((float) $this->original_price - (float) ($this->payment?->amount ?? $this->depositDue())
            - (float) $this->payment?->balance_paid_amount, 2));
    }

    public function outstandingAmount(): float
    {
        return in_array($this->status, ['cancelled', 'refunded'], true) || $this->payment?->status === 'refunded'
            ? 0.0
            : $this->remainingAmount();
    }

    public function visitLocation(): ?array
    {
        if ($this->visit_latitude === null || $this->visit_longitude === null) {
            return null;
        }

        return ['latitude' => (float) $this->visit_latitude, 'longitude' => (float) $this->visit_longitude];
    }

    public function currentStatus(): string
    {
        if ($this->status === 'pending' && $this->created_at?->lte(now()->subMinutes(self::RESPONSE_MINUTES))) {
            return 'expired';
        }
        if (in_array($this->status, ['approved', 'awaiting_payment'], true) && $this->payment_deadline?->lte(now())) {
            return 'expired';
        }

        return $this->status;
    }

    public function canCancel(bool $byCustomer): bool
    {
        $status = $this->currentStatus();

        return ($byCustomer && $status === 'pending') || in_array($status, ['approved', 'awaiting_payment', 'paid', 'confirmed'], true);
    }

    public function isAwaitingDeposit(): bool
    {
        return in_array($this->currentStatus(), ['approved', 'awaiting_payment'], true) && $this->payment_deadline?->isFuture();
    }

    public function rapidRequest(): HasOne
    {
        return $this->hasOne(RapidRequest::class);
    }

    /** All calculations are in hundredths of a dinar. */
    public function commissionParts(): array
    {
        $total = (int) round((float) $this->original_price * 100);
        $fee = (int) round((float) $this->rapid_fee * 100);
        $rapid = intdiv($fee * ($this->rapid_commission ?? 10) + 50, 100);
        $service = $this->service_commission === null
            ? intdiv($total * 10 + 50, 100) - $rapid
            : intdiv(($total - $fee) * $this->service_commission + 50, 100);

        return ['service' => $service, 'rapid' => $rapid];
    }

    public function depositDue(bool $lockPolicy = false): string|float|null
    {
        if ($this->currentStatus() === 'pending' || $this->isAwaitingDeposit()) {
            return $this->deposit_amount ?? BookingSetting::depositForPrice($this->original_price, $lockPolicy);
        }

        return $this->deposit_amount;
    }

    public function customerKeepsRefundOnCancellation(): bool
    {
        return $this->approved_at === null || $this->approved_at->gt(now()->subMinutes(self::PAYMENT_MINUTES));
    }

    public function refundRequest(): HasOne
    {
        return $this->hasOne(RefundRequest::class);
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}

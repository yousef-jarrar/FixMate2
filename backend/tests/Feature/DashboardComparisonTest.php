<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\Customer\BookingLifecycle;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class DashboardComparisonTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_comparison_uses_jordan_dates_and_scopes_vendor_wallet_and_bookings(): void
    {
        $this->travelTo(now(Booking::SCHEDULE_TIMEZONE)->setDate(2026, 12, 4)->setTime(1, 30));
        $now = now();
        $booking = $this->booking(['visit_area' => 'شفا بدران', 'booking_date' => '2026-12-04']);
        $other = $this->booking(['visit_area' => 'الرمثا، إربد', 'booking_date' => '2026-12-04']);
        $vendor = $booking->vendorService->vendor;
        $vendor->forceFill(['status' => 'active'])->save();
        Payment::create(['booking_id' => $booking->id, 'status' => 'paid', 'amount' => '25.50', 'paid_at' => $now->copy()->subDay(),
            'balance_paid_amount' => '24.50', 'balance_paid_at' => $now]);
        Payment::create(['booking_id' => $other->id, 'status' => 'paid', 'amount' => '40.00', 'paid_at' => $now]);
        WalletTransaction::create(['booking_id' => $booking->id, 'vendor_id' => $vendor->id, 'transaction_type' => 'payout', 'amount' => '45.00',
            'description' => BookingLifecycle::COMPLETION_PAYOUT]);
        WalletTransaction::create(['booking_id' => $other->id, 'vendor_id' => $other->vendorService->vendor_id, 'transaction_type' => 'payout', 'amount' => '30.00']);

        $this->getJson('/api/vendor/dashboard/comparison')->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs($vendor, 'web');
        $this->getJson('/api/vendor/dashboard/comparison?days=7')->assertOk()
            ->assertJsonPath('current_start', '2026-11-28')->assertJsonPath('previous_start', '2026-11-21')
            ->assertJsonPath('daily.all.2026-12-04', 4500)->assertJsonPath('earnings_daily.JO-AM.2026-12-04', 4500)
            ->assertJsonPath('regions', ['JO-AM' => 1])->assertJsonCount(1, 'recent')
            ->assertJsonPath('recent.0.id', $booking->id)->assertJsonMissingPath('recent.0.visit_area');
        $this->getJson('/api/vendor/dashboard/comparison?days=365')->assertUnprocessable();
        $this->getJson('/api/admin/dashboard/comparison')->assertForbidden();

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh(), 'web');
        $this->getJson('/api/admin/dashboard/comparison?days=7')->assertOk()
            ->assertJsonPath('daily.all.2026-12-04', 6450)
            ->assertJsonPath('daily.JO-AM.2026-12-03', 2550)
            ->assertJsonPath('daily.JO-IR.2026-12-04', 4000)
            ->assertJsonPath('earnings_daily.JO-AM.2026-12-04', 500)->assertJsonCount(2, 'recent');
    }
}

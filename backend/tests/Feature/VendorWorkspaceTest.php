<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class VendorWorkspaceTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_vendor_reads_only_their_workspace_and_decides_pending_bookings(): void
    {
        $booking = $this->booking(['booking_date' => today(Booking::SCHEDULE_TIMEZONE)->addWeek()->toDateString(), 'created_at' => now()]);
        $other = $this->booking(['created_at' => now()]);
        $vendor = $booking->vendorService->vendor;
        $vendor->forceFill(['status' => 'active'])->save();
        WalletTransaction::create(['vendor_id' => $vendor->id, 'booking_id' => $booking->id, 'transaction_type' => 'payout', 'amount' => '12.50']);
        WalletTransaction::create(['vendor_id' => $other->vendorService->vendor_id, 'booking_id' => $other->id, 'transaction_type' => 'payout', 'amount' => '20.00']);

        $this->getJson('/api/vendor/dashboard')->assertUnauthorized();
        $this->getJson('/api/vendor/wallet')->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs($vendor, 'web');
        $this->getJson('/api/vendor/dashboard')->assertOk()->assertJsonPath('data.pending_bookings', 1)
            ->assertJsonPath('data.booking_chart.values', [0, 0, 0, 0, 0, 0, 1])
            ->assertJsonPath('data.status_chart', ['labels' => ['pending'], 'values' => [1]]);
        $this->getJson('/api/vendor/bookings')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $booking->id)->assertJsonMissingPath('data.0.customer_email');
        $this->getJson('/api/vendor/wallet')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.amount', '12.50');
        $this->patchJson('/api/vendor/bookings/'.$other->id, ['status' => 'approved'])->assertNotFound();

        $overlap = $booking->replicate();
        $overlap->save();
        BookingSetting::whereKey(BookingSetting::BOOKING_POLICY_ID)->delete();
        $this->patchJson('/api/vendor/bookings/'.$booking->id, ['status' => 'approved'])->assertConflict();
        $this->assertNull($booking->refresh()->payment_deadline);
        BookingSetting::setDepositPercentage(20);
        $this->patchJson('/api/vendor/bookings/'.$booking->id, ['status' => 'approved'])->assertNoContent();
        $this->assertNotNull($booking->refresh()->payment_deadline);
        $this->assertSame('approved', $booking->status);
        $this->patchJson('/api/vendor/bookings/'.$overlap->id, ['status' => 'approved'])->assertConflict();
        $this->patchJson('/api/vendor/bookings/'.$overlap->id, ['status' => 'rejected'])->assertNoContent();
        $this->patchJson('/api/vendor/bookings/'.$booking->id, ['status' => 'rejected'])->assertConflict();
        $this->assertSame(2, Notification::where('user_id', $booking->customer_id)->where('type', 'booking')->count());
        $this->deleteJson('/api/vendor/availability/'.$booking->availability_id)->assertConflict();
    }

    public function test_vendor_filters_by_effective_booking_status_and_sees_payment_separately(): void
    {
        $visit = $this->booking([
            'service_name' => 'Panel maintenance', 'booking_date' => '2026-12-07',
            'status' => 'in_progress', 'vendor_completed_at' => now(), 'customer_completed_at' => now(),
        ]);
        Payment::create(['booking_id' => $visit->id, 'status' => 'paid', 'amount' => '15.00']);
        $paid = $visit->replicate()->forceFill(['status' => 'completed']);
        $paid->save();
        Payment::create(['booking_id' => $paid->id, 'status' => 'paid', 'amount' => '15.00', 'balance_paid_amount' => '35.00']);
        $expired = $visit->replicate()->forceFill(['status' => 'approved', 'payment_deadline' => now()->subMinute()]);
        $expired->save();
        $this->booking(['service_name' => 'Panel maintenance', 'status' => 'in_progress']);

        $path = '/api/vendor/bookings';
        $this->actingAs($visit->vendorService->vendor, 'web');
        $this->getJson($path.'?q=Panel&from=2026-12-07&to=2026-12-07&status=awaiting_balance')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $visit->id)
            ->assertJsonPath('data.0.payment_status', 'awaiting_balance')->assertJsonPath('data.0.balance_due', '35.00');
        $this->getJson($path.'?status=completed')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $paid->id)
            ->assertJsonPath('data.0.payment_status', 'paid_in_full');
        $this->getJson($path.'?status=expired')->assertOk()->assertJsonPath('data.0.id', $expired->id);
        $this->getJson($path.'?status=awaiting_payment')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($path.'?from=2026-12-08&to=2026-12-07')->assertUnprocessable()->assertJsonValidationErrors('to');
    }

    public function test_vendor_can_manage_non_overlapping_weekly_hours(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $other = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $window = RecurringAvailability::forceCreate([
            'vendor_id' => $other->id, 'day_of_week' => 1, 'start_time' => '09:00:00', 'end_time' => '11:00:00',
        ]);
        $path = '/api/vendor/availability';
        $this->actingAs($vendor, 'web');
        $fields = ['day_of_week' => 1, 'start_time' => '09:00', 'end_time' => '11:00'];
        $this->patchJson($path.'/'.$window->id, $fields)->assertNotFound();
        $this->deleteJson($path.'/'.$window->id)->assertNotFound();
        $this->postJson($path, array_replace($fields, ['end_time' => '08:59']))->assertUnprocessable()
            ->assertJsonValidationErrors('end_time');
        $this->postJson($path, $fields + ['vendor_id' => $other->id])->assertCreated();
        $this->postJson($path, array_replace($fields, ['start_time' => '10:00']))->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');
        $this->postJson($path, array_replace($fields, ['start_time' => '11:00', 'end_time' => '12:00']))->assertCreated();
        $mine = RecurringAvailability::where('vendor_id', $vendor->id)->orderBy('id')->firstOrFail();
        $this->getJson($path)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $mine->id);
        $this->patchJson($path.'/'.$mine->id, array_replace($fields, ['start_time' => '08:00']))->assertNoContent();
        $this->deleteJson($path.'/'.$mine->id)->assertNoContent();
        $this->getJson($path)->assertOk()->assertJsonCount(1, 'data');
        $this->assertFalse((bool) $mine->refresh()->is_active);
    }
}

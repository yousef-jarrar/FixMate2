<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminBookingListTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_an_active_admin_can_filter_by_names_id_service_status_and_dates(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $booking = $this->booking(['service_name' => '<b>Panel maintenance</b>']);
        $this->booking(['service_name' => 'Panel wrong date', 'booking_date' => '2026-12-08']);
        $this->booking(['service_name' => 'Panel wrong status', 'status' => 'rejected']);

        $this->actingAs($admin)->getJson(route('api.admin.bookings.index', [
            'q' => 'Panel', 'status' => 'pending', 'from' => '2026-12-07', 'to' => '2026-12-07',
        ]))->assertOk()->assertJsonPath('data.0.service_name', '<b>Panel maintenance</b>')
            ->assertJsonCount(1, 'data');

        foreach ([(string) $booking->id, $booking->customer->first_name, $booking->vendorService->vendor->last_name] as $search) {
            $this->getJson(route('api.admin.bookings.index', ['q' => $search]))->assertOk()
                ->assertJsonFragment(['id' => $booking->id]);
        }

        $this->getJson(route('api.admin.bookings.index', ['from' => '2026-12-08', 'to' => '2026-12-07']))
            ->assertUnprocessable()->assertJsonValidationErrors('to');
    }

    public function test_recent_bookings_are_capped_at_two_pages_and_full_history_keeps_the_filters(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $oldest = $this->booking(['service_name' => 'Panel oldest']);
        for ($i = 0; $i < 30; $i++) {
            $oldest->replicate()->forceFill(['service_name' => 'Panel newer'])->save();
        }

        $this->getJson(route('api.admin.bookings.index', ['q' => 'Panel', 'page' => 2]))->assertOk()
            ->assertJsonPath('pagination.total', 30)->assertJsonPath('pagination.last_page', 2)->assertJsonCount(15, 'data')
            ->assertDontSee('Panel oldest');

        $this->getJson(route('api.admin.bookings.index', ['q' => 'Panel', 'full' => 1, 'page' => 3]))
            ->assertOk()->assertJsonPath('pagination.current_page', 3)
            ->assertJsonPath('pagination.total', 31)->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $oldest->id)->assertJsonPath('data.0.service_name', 'Panel oldest');
    }

    public function test_booking_details_and_archive_keep_the_payment_and_status(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $booking = $this->booking(['status' => 'paid']);
        Payment::create(['booking_id' => $booking->id, 'status' => 'paid', 'amount' => '10.05']);

        $details = route('api.admin.bookings.show', $booking);
        $archive = route('api.admin.bookings.destroy', $booking);
        $this->getJson(route('api.admin.bookings.index', ['q' => $booking->id]))->assertOk()
            ->assertJsonPath('data.0.status', 'paid')->assertJsonPath('data.0.payment_status', 'deposit_paid');
        $this->getJson($details)->assertOk()->assertJsonPath('data.payment.amount', '10.05')->assertJsonPath('data.archived_at', null);
        $this->deleteJson($archive)->assertOk();
        $this->assertSoftDeleted($booking);
        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'paid']);
        $this->assertDatabaseHas('payments', ['booking_id' => $booking->id, 'amount' => '10.05']);

        $this->getJson(route('api.admin.bookings.index'))->assertOk()->assertJsonCount(0, 'data');
        $this->getJson(route('api.admin.bookings.index', ['archived' => 1]))->assertOk()
            ->assertJsonPath('data.0.id', $booking->id)->assertJsonPath('depositPercentage', null);
        $this->getJson($details)->assertOk()->assertJsonPath('data.payment.amount', '10.05')
            ->assertJsonPath('data.archived_at', $booking->fresh()->deleted_at->toIso8601String());
        $this->deleteJson($archive)->assertNotFound();
        $this->getJson(route('api.admin.bookings.show', PHP_INT_MAX))->assertNotFound();
    }

    public function test_react_booking_details_preserve_financial_records_after_archive(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $booking = $this->booking([
            'status' => 'cancelled',
            'created_at' => '2026-12-03 08:00:00',
            'approved_at' => '2026-12-04 09:00:00',
            'cancelled_at' => '2026-12-05 10:00:00',
            'cancellation_refund_amount' => '7.00',
            'cancellation_platform_share' => '1.00',
            'visit_notes' => 'private booking notes',
            'visit_latitude' => 32.03,
            'visit_longitude' => 35.94,
        ]);
        $payment = Payment::create([
            'booking_id' => $booking->id, 'status' => 'paid', 'amount' => '10.05', 'paid_at' => '2026-12-04 10:00:00',
        ]);
        RefundRequest::forceCreate([
            'booking_id' => $booking->id, 'customer_id' => $booking->customer_id, 'status' => 'accepted',
            'reason' => 'Customer requested a refund.', 'refund_amount' => '7.00', 'evidence_path' => 'private/example.pdf',
        ]);
        WalletTransaction::create([
            'booking_id' => $booking->id, 'vendor_id' => $booking->vendorService->vendor_id,
            'transaction_type' => 'refund_share', 'amount' => '2.05',
        ]);
        $url = route('api.admin.bookings.show', ['booking' => $booking]);

        $details = $this->getJson($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonMissingPath('html')->assertJsonPath('data.archived_at', null)
            ->assertJsonPath('data.customer_email', $booking->customer->email)
            ->assertJsonPath('data.technician_email', $booking->vendorService->vendor->email)
            ->assertJsonPath('data.payment', [
                'id' => $payment->id, 'status' => 'paid', 'amount' => '10.05', 'paid_at' => '2026-12-04T10:00:00+00:00',
                'balance_paid_amount' => null, 'balance_paid_at' => null, 'remaining_amount' => 0,
            ])
            ->assertJsonPath('data.location', ['latitude' => 32.03, 'longitude' => 35.94])
            ->assertJsonPath('data.refund.refund_amount', '7.00')
            ->assertJsonPath('data.cancellation', ['refund_amount' => '7.00', 'platform_share' => '1.00', 'vendor_share' => '2.05'])
            ->assertJsonPath('data.timeline.2', ['event' => 'cancelled', 'at' => '2026-12-05T10:00:00+00:00'])
            ->assertJsonMissingPath('data.refund.evidence_path')
            ->assertJsonMissingPath('data.visit_notes')
            ->json('data');

        $this->getJson('/api/admin/payments/'.$payment->id)->assertOk()->assertJsonPath('data.remaining_amount', 0);
        $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertOk();
        $this->assertSoftDeleted($booking);
        $this->getJson($url)->assertOk()->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.archived_at', $booking->fresh()->deleted_at->toIso8601String())
            ->assertJsonPath('data.payment', $details['payment'])
            ->assertJsonPath('data.refund', $details['refund']);
        $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertNotFound();
    }

    public function test_the_booking_api_requires_an_active_admin(): void
    {
        $booking = $this->booking();
        $this->getJson(route('api.admin.bookings.index'))->assertUnauthorized();
        $details = route('api.admin.bookings.show', ['booking' => $booking]);
        $this->getJson($details)->assertUnauthorized();
        $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            $this->actingAs(User::factory()->create($attributes)->refresh());
            $this->getJson(route('api.admin.bookings.index'))->assertForbidden();
            $this->getJson($details)->assertForbidden();
            $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertForbidden();
            $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 25])->assertForbidden();
        }

        $this->assertNotSoftDeleted($booking);
    }

    public function test_booking_list_returns_json_and_rejects_invalid_filters(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $token = $admin->createToken('booking-test')->plainTextToken;
        $booking = $this->booking(['visit_notes' => 'private contact instructions']);

        $this->withToken($token)->getJson(route('api.admin.bookings.index', ['q' => $booking->id]))
            ->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonStructure(['activeCount', 'archivedCount', 'depositPercentage', 'data', 'pagination'])
            ->assertJsonPath('data.0.id', $booking->id)->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('pagination.per_page', 15)->assertJsonMissingPath('data.0.visit_notes')
            ->assertJsonMissingPath('html')->assertJsonPath('statuses.0', 'pending')
            ->assertJsonPath('data.0', [
                'id' => $booking->id,
                'service_name' => $booking->service_name,
                'customer_name' => $booking->customer->first_name.' '.$booking->customer->last_name,
                'technician_name' => $booking->vendorService->vendor->first_name.' '.$booking->vendorService->vendor->last_name,
                'booking_date' => '2026-12-07',
                'start_time' => substr($booking->start_time, 0, 5),
                'end_time' => substr($booking->end_time, 0, 5),
                'original_price' => $booking->fresh()->original_price,
                'status' => $booking->status,
                'payment_status' => 'unrecorded',
                'balance_due' => null,
            ])->assertDontSee('private contact instructions');

        $this->getJson(route('api.admin.bookings.show', $booking))->assertOk()->assertJsonPath('data.id', $booking->id);
        $this->getJson(route('api.admin.bookings.index', ['status' => 'invalid', 'from' => '2026-12-08', 'to' => '2026-12-07']))
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'to']);
        $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertOk()->assertJsonStructure(['message']);
        $this->assertSoftDeleted($booking);
    }

    public function test_admin_sign_in_and_deposit_changes_keep_the_existing_booking_amount(): void
    {
        $password = 'BookingTestAdmin2026!';
        $admin = User::factory()->create(['role' => 'admin', 'password' => $password]);
        $booking = $this->booking(['deposit_amount' => '10.05']);

        $this->postJson(route('login'), ['email' => strtoupper($admin->email), 'password' => $password, 'remember' => '1'])
            ->assertOk();
        $this->assertAuthenticatedAs($admin);
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 35])->assertOk();
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 101])->assertUnprocessable();
        $this->assertDatabaseHas('booking_settings', ['id' => 1, 'deposit_percentage' => 35]);
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 40])->assertOk();
        $this->assertDatabaseHas('booking_settings', ['id' => 1, 'deposit_percentage' => 40]);
        $this->getJson(route('api.admin.bookings.index'))->assertOk()->assertJsonPath('depositPercentage', 40);
        $this->getJson(route('api.admin.bookings.index', ['archived' => 1]))->assertOk()
            ->assertJsonPath('depositPercentage', null);
        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'deposit_amount' => '10.05']);
        $this->postJson(route('logout'))->assertOk();
        $this->assertGuest('web');
    }

    public function test_a_local_admin_can_be_created_without_promoting_an_existing_account(): void
    {
        $this->artisan('fixmate:make-admin', ['email' => 'booking-admin@example.invalid'])
            ->expectsQuestion('Password', 'BookingTestAdmin2026!')->assertSuccessful();
        $this->assertDatabaseHas('users', ['email' => 'booking-admin@example.invalid', 'role' => 'admin']);

        $customer = User::factory()->create();
        $this->artisan('fixmate:make-admin', ['email' => $customer->email])->assertFailed();
        $this->assertSame('customer', $customer->refresh()->role);
    }
}

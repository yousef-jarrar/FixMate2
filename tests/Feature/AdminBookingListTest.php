<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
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

        $this->actingAs($admin)->get(route('admin.bookings.index', [
            'q' => 'Panel', 'status' => 'pending', 'from' => '2026-12-07', 'to' => '2026-12-07',
        ]))->assertOk()->assertSee('<b>Panel maintenance</b>')->assertDontSee('<b>Panel maintenance</b>', false)
            ->assertDontSee('Panel wrong date')->assertDontSee('Panel wrong status');

        foreach ([(string) $booking->id, $booking->customer->first_name, $booking->vendorService->vendor->last_name] as $search) {
            $this->get(route('admin.bookings.index', ['q' => $search]))->assertOk()->assertSee('Panel maintenance');
        }

        $this->from(route('admin.bookings.index'))->get(route('admin.bookings.index', ['from' => '2026-12-08', 'to' => '2026-12-07']))
            ->assertRedirect(route('admin.bookings.index'))->assertSessionHasErrors('to');
    }

    public function test_recent_bookings_are_capped_at_two_pages_and_full_history_keeps_the_filters(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $oldest = $this->booking(['service_name' => 'Panel oldest']);
        $rows = array_fill(0, 30, $oldest->getAttributes());
        $rows = array_map(function (array $row): array {
            unset($row['id']);
            $row['service_name'] = 'Panel newer';

            return $row;
        }, $rows);
        DB::table('bookings')->insert($rows);

        $this->get(route('admin.bookings.index', ['q' => 'Panel', 'page' => 2]))->assertOk()
            ->assertViewHas('bookings', fn ($bookings) => $bookings->total() === 30 && $bookings->count() === 15 && $bookings->lastPage() === 2)
            ->assertDontSee('Panel oldest');

        $this->get(route('admin.bookings.index', ['q' => 'Panel', 'full' => 1, 'page' => 3]))->assertOk()
            ->assertViewHas('bookings', fn ($bookings) => $bookings->total() === 31 && $bookings->sole()->is($oldest))
            ->assertSee('q=Panel&amp;full=1&amp;page=2', false);
    }

    public function test_booking_details_and_archive_keep_the_payment_and_status(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $booking = $this->booking(['status' => 'paid']);
        DB::table('payments')->insert(['booking_id' => $booking->id, 'status' => 'paid', 'amount' => '10.05']);

        $this->get(route('admin.bookings.show', $booking))->assertOk()->assertSee('10.05')->assertSee('data-archive-action', false);
        $this->delete(route('admin.bookings.destroy', $booking))->assertRedirect(route('admin.bookings.index'));
        $this->assertSoftDeleted($booking);
        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'status' => 'paid']);
        $this->assertDatabaseHas('payments', ['booking_id' => $booking->id, 'amount' => '10.05']);

        $this->get(route('admin.bookings.index'))->assertOk()->assertDontSee($booking->service_name);
        $this->get(route('admin.bookings.index', ['archived' => 1]))->assertOk()->assertSee($booking->service_name)->assertDontSee('deposit-percentage', false);
        $this->get(route('admin.bookings.show', $booking))->assertOk()->assertSee('10.05')->assertDontSee('data-archive-action', false);
        $this->delete(route('admin.bookings.destroy', $booking))->assertNotFound();
        $this->get(route('admin.bookings.show', PHP_INT_MAX))->assertNotFound();
    }

    public function test_the_web_and_api_require_an_active_admin(): void
    {
        $booking = $this->booking();
        $this->get(route('admin.bookings.index'))->assertRedirect(route('login'));
        $this->getJson(route('api.admin.bookings.index'))->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            $this->actingAs(User::factory()->create($attributes)->refresh());
            $this->get(route('admin.bookings.index'))->assertForbidden();
            $this->getJson(route('api.admin.bookings.index'))->assertForbidden();
            $this->delete(route('admin.bookings.destroy', $booking))->assertForbidden();
            $this->get(route('admin.bookings.show', PHP_INT_MAX))->assertForbidden();
            $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 25])->assertForbidden();
        }

        $this->assertNotSoftDeleted($booking);
    }

    public function test_api_returns_the_original_contract_and_rejects_invalid_filters(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $token = $admin->createToken('booking-test')->plainTextToken;
        $booking = $this->booking(['visit_notes' => 'private contact instructions']);

        $this->withToken($token)->getJson(route('api.admin.bookings.index', ['q' => $booking->id]))
            ->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonStructure(['html', 'activeCount', 'archivedCount', 'depositPercentage', 'data', 'pagination'])
            ->assertJsonPath('data.0.id', $booking->id)->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('pagination.per_page', 15)->assertJsonMissingPath('data.0.visit_notes')
            ->assertDontSee('private contact instructions');

        $this->getJson(route('api.admin.bookings.show', $booking))->assertOk()->assertJsonPath('data.id', $booking->id);
        $this->getJson(route('api.admin.bookings.index', ['status' => 'invalid', 'from' => '2026-12-08', 'to' => '2026-12-07']))
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'to']);
        $this->deleteJson(route('api.admin.bookings.destroy', $booking))->assertOk()->assertJsonPath('location', route('admin.bookings.index'));
        $this->assertSoftDeleted($booking);
    }

    public function test_admin_sign_in_and_deposit_changes_keep_the_existing_booking_amount(): void
    {
        $password = 'BookingTestAdmin2026!';
        $admin = User::factory()->create(['role' => 'admin', 'password' => $password]);
        $booking = $this->booking(['deposit_amount' => '10.05']);

        $this->post(route('login'), ['email' => strtoupper($admin->email), 'password' => $password, 'remember' => '1'])
            ->assertRedirect(route('admin.dashboard'));
        $this->assertAuthenticatedAs($admin);
        $this->post(route('admin.booking-settings.deposit'), ['deposit_percentage' => 35])->assertRedirect(route('admin.bookings.index'));
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 101])->assertUnprocessable();
        $this->assertDatabaseHas('booking_settings', ['id' => 1, 'deposit_percentage' => 35]);
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 40])->assertOk();
        $this->assertDatabaseHas('booking_settings', ['id' => 1, 'deposit_percentage' => 40]);
        $this->assertDatabaseHas('bookings', ['id' => $booking->id, 'deposit_amount' => '10.05']);
        $this->post(route('logout'))->assertRedirect(route('home'));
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

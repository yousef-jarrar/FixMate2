<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminUsersTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_search_filters_and_pagination_work_on_the_web_and_api(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $target = User::factory()->create(['first_name' => '<Iman>', 'last_name' => 'Salem', 'email' => 'distinct-salem@example.invalid']);
        User::factory()->create(['first_name' => 'Iman', 'last_name' => 'Hasan']);
        $oldest = User::factory()->create(['last_name' => 'OverviewFixture', 'role' => 'vendor', 'gender' => 'female', 'status' => 'inactive']);
        User::factory()->count(5)->create(['last_name' => 'OverviewFixture', 'role' => 'vendor', 'gender' => 'female', 'status' => 'inactive']);
        User::factory()->create(['last_name' => 'OverviewFixture', 'role' => 'vendor', 'gender' => 'male', 'status' => 'inactive']);
        User::factory()->create(['last_name' => 'OverviewFixture', 'role' => 'vendor', 'gender' => 'female', 'status' => 'active']);
        User::factory()->create(['last_name' => 'OverviewFixture', 'role' => 'customer', 'gender' => 'female', 'status' => 'inactive']);
        $this->actingAs($admin);

        foreach (['<Iman> Salem', 'distinct-salem@', 'Salem'] as $search) {
            $this->get(route('admin.admin.Users', ['search' => $search]))->assertOk()
                ->assertViewHas('users', fn ($users) => $users->total() === 1 && $users->first()->is($target))
                ->assertSee('<Iman> Salem')->assertDontSee('<Iman> Salem', false);
        }

        $filters = ['search' => 'OverviewFixture', 'role' => 'vendor', 'gender' => 'female', 'status' => 'inactive'];
        $this->get(route('admin.admin.Users', $filters))->assertOk()
            ->assertViewHas('users', fn ($users) => $users->total() === 6 && $users->count() === 5)
            ->assertSee('role=vendor&amp;gender=female&amp;status=inactive&amp;page=2', false);

        $this->getJson(route('api.admin.users.index', $filters + ['page' => 2]))->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('pagination', ['current_page' => 2, 'last_page' => 2, 'per_page' => 5, 'total' => 6])
            ->assertJsonPath('data.0.id', $oldest->id)->assertJsonMissingPath('data.0.email')
            ->assertJsonMissingPath('data.0.password')->assertJsonMissingPath('data.0.remember_token');
        $this->getJson(route('api.admin.users.index', ['search' => 'distinct-salem@', 'role' => 'unrecognized']))
            ->assertOk()->assertJsonPath('pagination.total', 1);
        $this->getJson(route('api.admin.users.index', ['search' => ['invalid']]))->assertUnprocessable()->assertJsonValidationErrors('search');
    }

    public function test_status_changes_preserve_web_toggle_and_api_retry_semantics(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $user = User::factory()->create();
        $directory = route('admin.admin.Users', ['role' => 'customer']);
        $this->actingAs($admin)->from($directory);

        $this->put(route('admin.users.toggle-status', $user))->assertRedirect($directory)->assertSessionHas('success');
        $this->assertSame('inactive', $user->refresh()->status);
        $this->put(route('admin.users.toggle-status', $user))->assertRedirect($directory);
        $this->assertSame('active', $user->refresh()->status);
        $this->put(route('admin.users.toggle-status', $admin))->assertSessionHas('error');

        $api = route('api.admin.users.toggle-status', $user);
        $this->putJson($api, ['status' => 'suspended'])->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->putJson($api, ['status' => 'inactive', 'role' => 'admin'])->assertOk()->assertJsonPath('location', $directory);
        $this->putJson($api, ['status' => 'inactive'])->assertOk();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'role' => 'customer', 'status' => 'inactive']);
        $this->putJson(route('api.admin.users.toggle-status', $admin), ['status' => 'inactive'])->assertUnprocessable();
        $this->assertSame('active', $admin->refresh()->status);
    }

    public function test_deletion_preserves_the_original_guards_and_related_record_behavior(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $otherAdmin = User::factory()->create(['role' => 'admin']);
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $vendor = $offer->vendor;
        DB::table('services')->where('id', $offer->service_id)->update(['suggested_by' => $vendor->id]);
        DB::table('payments')->insert(['booking_id' => $booking->id, 'amount' => '27.50', 'status' => 'paid']);
        $this->actingAs($admin)->from(route('admin.admin.Users'));

        $this->delete(route('admin.users.destroy', $admin))->assertSessionHas('error');
        $this->deleteJson(route('api.admin.users.destroy', $otherAdmin))->assertUnprocessable();
        $this->assertModelExists($admin);
        $this->assertModelExists($otherAdmin);

        $this->delete(route('admin.users.destroy', $vendor))->assertRedirect(route('admin.admin.Users'))->assertSessionHas('success');
        $this->assertModelMissing($vendor);
        $this->assertDatabaseHas('services', ['id' => $offer->service_id, 'suggested_by' => null]);
        $this->assertDatabaseMissing('bookings', ['id' => $booking->id]);
        $this->assertDatabaseMissing('payments', ['booking_id' => $booking->id]);

        $customer = User::factory()->create();
        $this->deleteJson(route('api.admin.users.destroy', $customer))->assertOk()->assertJsonPath('location', route('admin.admin.Users'));
        $this->assertModelMissing($customer);
        $this->deleteJson(route('api.admin.users.destroy', $customer))->assertNotFound();
    }

    public function test_user_management_is_admin_only_and_profiles_keep_contacts_private(): void
    {
        $user = User::factory()->create(['phone' => '0791122334']);
        $this->get(route('admin.admin.Users'))->assertRedirect(route('login'));
        $this->getJson(route('api.admin.users.index'))->assertUnauthorized();
        $this->get(route('users.profile.show', $user))->assertRedirect(route('login'));

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes)->refresh());
            $this->get(route('admin.admin.Users'))->assertForbidden();
            $this->getJson(route('api.admin.users.index'))->assertForbidden();
            $this->deleteJson(route('api.admin.users.destroy', $user))->assertForbidden();
            $this->put(route('admin.users.toggle-status', $user))->assertForbidden();
            $profile = $this->get(route('users.profile.show', $user));
            if ($attributes['role'] === 'vendor') {
                $profile->assertOk()->assertSee($user->first_name)->assertDontSee($user->email)->assertDontSee($user->phone);
            } else {
                $profile->assertForbidden();
            }
        }

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $this->get(route('users.profile.show', $user))->assertOk()->assertSee($user->email)->assertSee($user->phone);
        $this->get(route('admin.dashboard'))->assertOk()->assertSee(route('admin.admin.Users', ['role' => 'vendor']));
    }
}

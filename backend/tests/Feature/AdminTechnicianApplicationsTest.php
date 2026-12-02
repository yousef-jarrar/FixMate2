<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminTechnicianApplicationsTest extends TestCase
{
    use DatabaseTransactions;

    public function test_pending_requests_sort_first_and_original_filters_work(): void
    {
        Storage::fake('local');
        $pending = $this->application(['work_type' => 'Plumbing', 'experience_years' => 7, 'applied_at' => '2026-11-05', 'permit_expiry_date' => '2027-03-20'], ['first_name' => 'Nora', 'last_name' => 'Saleh']);
        $this->application(['application_status' => 'approved', 'updated_at' => now()], ['first_name' => 'Sami', 'last_name' => 'Haddad']);
        for ($i = 0; $i < 4; $i++) {
            $this->application(['application_status' => 'rejected']);
        }

        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $this->getJson(route('api.admin.applications.index'))->assertOk()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('pagination.total', 6)->assertJsonPath('pagination.per_page', 5)->assertJsonPath('data.0.id', $pending->id);
        $this->getJson(route('api.admin.applications.index', ['status' => 'reviewed']))->assertOk()
            ->assertJsonFragment(['name' => 'Sami Haddad'])->assertJsonMissing(['name' => 'Nora Saleh']);
        $filters = ['search' => 'Nora Saleh', 'status' => 'pending', 'work_type' => 'Plumbing', 'experience_from' => 5, 'experience_to' => 8,
            'applied_from' => '2026-11-01', 'applied_to' => '2026-11-10', 'permit_from' => '2027-03-01', 'permit_to' => '2027-03-31'];
        $this->getJson(route('api.admin.applications.index', $filters))->assertOk()
            ->assertJsonPath('pagination.total', 1)->assertJsonPath('data.0.id', $pending->id)
            ->assertJsonMissingPath('data.0.work_permit_path')->assertJsonMissingPath('data.0.national_number')->assertSee('Nora Saleh');
        $this->getJson(route('api.admin.applications.index', ['experience_from' => 9, 'experience_to' => 3]))
            ->assertUnprocessable()->assertJsonValidationErrors('experience_to');
    }

    public function test_a_jordanian_application_requires_review_and_promotes_once(): void
    {
        $application = $this->application(['nationality' => 'jordanian', 'national_number' => '0012345678']);
        $this->assertNotSame('0012345678', $application->getRawOriginal('national_number'));
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $this->actingAs($admin);
        $this->getJson(route('api.admin.applications.index'))->assertOk()
            ->assertJsonMissingPath('html')->assertJsonMissingPath('data.0.national_number');
        $this->getJson(route('api.admin.applications.show', $application))->assertOk()
            ->assertJsonPath('data.national_number', '0012345678')->assertJsonMissingPath('data.work_permit_path');
        $approval = route('api.admin.applications.approved', $application);
        $this->putJson($approval)->assertUnprocessable()->assertJsonValidationErrors('permit_reviewed');
        $this->assertDatabaseHas('vendor_profiles', ['id' => $application->id, 'application_status' => 'pending']);
        $this->putJson($approval, ['permit_reviewed' => '1'])->assertOk();
        $this->putJson($approval)->assertNotFound();
        $this->assertDatabaseHas('users', ['id' => $application->user_id, 'role' => 'vendor']);
        $this->assertDatabaseHas('vendor_profiles', ['id' => $application->id, 'application_status' => 'approved']);
        $this->assertDatabaseCount('notifications', 1);
        $this->assertDatabaseHas('notifications', ['user_id' => $application->user_id, 'type' => 'vendor_application']);
    }

    public function test_permit_download_and_approval_require_an_existing_valid_permit(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('vendor-permits/test.pdf', 'Test permit');
        $valid = $this->application(['work_permit_path' => 'vendor-permits/test.pdf', 'permit_expiry_date' => today()]);
        $expired = $this->application(['work_permit_path' => 'vendor-permits/test.pdf', 'permit_expiry_date' => today()->subDay()]);
        $missing = $this->application(['work_permit_path' => 'vendor-permits/missing.pdf', 'permit_expiry_date' => today()]);
        $outside = $this->application(['work_permit_path' => 'private/test.pdf', 'permit_expiry_date' => today()]);
        $noNumber = $this->application(['nationality' => 'jordanian']);
        Storage::disk('local')->put('private/test.pdf', 'Unrelated file');

        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $this->getJson(route('api.admin.applications.permit', $valid))->assertDownload('test.pdf')->assertHeader('Cache-Control', 'no-store, private');
        $this->getJson(route('api.admin.applications.show', $valid))->assertOk()
            ->assertJsonPath('data.permit_url', route('api.admin.applications.permit', $valid, absolute: false));
        $this->getJson(route('api.admin.applications.show', $missing))->assertOk()->assertJsonPath('data.permit_url', null);
        $this->getJson(route('api.admin.applications.permit', $missing))->assertNotFound();
        $this->getJson(route('api.admin.applications.permit', $outside))->assertNotFound();
        foreach ([$expired, $missing, $outside, $noNumber] as $invalid) {
            $this->putJson(route('api.admin.applications.approved', $invalid), ['permit_reviewed' => '1'])->assertUnprocessable()->assertJsonValidationErrors('permit_reviewed');
            $this->assertSame('pending', $invalid->refresh()->application_status);
        }
        $this->putJson(route('api.admin.applications.approved', $valid), ['permit_reviewed' => '1'])->assertOk();
        $this->assertSame('vendor', $valid->user->role);
        $this->assertDatabaseCount('notifications', 1);
    }

    public function test_rejection_cannot_be_repeated_and_keeps_the_customer_role(): void
    {
        $application = $this->application();
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $this->putJson(route('api.admin.applications.rejected', $application))->assertOk();
        $this->putJson(route('api.admin.applications.rejected', $application))->assertNotFound();
        $this->assertSame('rejected', $application->refresh()->application_status);
        $this->assertSame('customer', $application->user->role);
        $this->assertDatabaseCount('notifications', 1);
    }

    public function test_only_active_admins_can_list_decide_or_download(): void
    {
        $application = $this->application();
        $this->getJson(route('api.admin.applications.index'))->assertUnauthorized();
        $this->getJson(route('api.admin.applications.permit', $application))->assertUnauthorized();
        $this->getJson(route('api.admin.applications.show', $application))->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes)->refresh(), 'web');
            $this->getJson(route('api.admin.applications.permit', $application))->assertForbidden();
            $this->getJson(route('api.admin.applications.show', $application))->assertForbidden();
            $this->putJson(route('api.admin.applications.rejected', $application))->assertForbidden();
            $this->putJson(route('api.admin.applications.approved', $application), ['permit_reviewed' => '1'])->assertForbidden();
        }
        $this->assertSame('pending', $application->refresh()->application_status);
        $this->assertDatabaseCount('notifications', 0);
    }

    private function application(array $attributes = [], array $user = []): VendorProfile
    {
        return VendorProfile::forceCreate(array_replace([
            'user_id' => User::factory()->create($user)->id,
            'experience_years' => 4,
            'bio' => 'Synthetic application for review',
            'work_type' => 'Electrical repairs',
            'nationality' => 'non_jordanian',
            'application_status' => 'pending',
            'applied_at' => now(),
        ], $attributes));
    }
}

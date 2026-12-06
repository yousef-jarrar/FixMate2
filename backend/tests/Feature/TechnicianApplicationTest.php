<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TechnicianApplicationTest extends TestCase
{
    use DatabaseTransactions;

    private const ENDPOINT = '/api/technician-application';

    public function test_customer_submits_once_and_sees_admin_approval(): void
    {
        $customer = User::factory()->create();
        $otherCustomer = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->signInAs($customer);
        $this->getJson(self::ENDPOINT)->assertOk()->assertExactJson(['data' => null]);

        $form = $this->application() + ['nationality' => 'jordanian', 'national_number' => '0012345678'];
        $this->postJson(self::ENDPOINT, $form + ['user_id' => $otherCustomer->id, 'application_status' => 'approved'])
            ->assertCreated()->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.status', 'pending')->assertJsonMissingPath('data.national_number');
        $this->postJson(self::ENDPOINT, $form)->assertConflict();

        $application = VendorProfile::where('user_id', $customer->id)->sole();
        $this->assertNull($application->work_permit_path);
        $this->assertNotSame('0012345678', $application->getRawOriginal('national_number'));

        $this->signInAs($otherCustomer);
        $this->getJson(self::ENDPOINT.'?user_id='.$customer->id)->assertOk()->assertExactJson(['data' => null]);

        $this->signInAs($admin);
        $this->getJson(self::ENDPOINT)->assertForbidden();
        $this->getJson(route('api.admin.applications.show', $application))->assertOk()
            ->assertJsonPath('data.national_number', '0012345678');
        $this->putJson(route('api.admin.applications.approved', $application), ['permit_reviewed' => true])->assertOk();

        $this->signInAs($customer->refresh());
        $this->getJson(self::ENDPOINT)->assertOk()->assertJsonPath('data.status', 'approved');
        $this->getJson('/api/user')->assertOk()->assertJsonPath('role', 'vendor');
        $this->postJson(self::ENDPOINT, $form)->assertForbidden();
    }

    public function test_permit_validation_private_download_and_rejection(): void
    {
        Storage::fake('local');
        $this->postJson(self::ENDPOINT)->assertUnauthorized();
        $this->signInAs(User::factory()->create(['status' => 'suspended']));
        $this->getJson(self::ENDPOINT)->assertForbidden();

        $customer = User::factory()->create();
        $this->signInAs($customer);
        $form = $this->application() + ['nationality' => 'non_jordanian'];
        $this->postJson(self::ENDPOINT, $form)->assertUnprocessable()
            ->assertJsonValidationErrors(['work_permit', 'permit_expiry_date']);
        $this->withHeader('Accept', 'application/json')->post(self::ENDPOINT, $form + [
            'permit_expiry_date' => today()->subDay()->toDateString(),
            'work_permit' => UploadedFile::fake()->create('permit.txt', 2, 'text/plain'),
        ])->assertUnprocessable()->assertJsonValidationErrors(['work_permit', 'permit_expiry_date']);
        $this->assertSame([], Storage::disk('local')->allFiles('vendor-permits'));

        $this->post(self::ENDPOINT, $form + [
            'permit_expiry_date' => today()->addMonth()->toDateString(),
            'work_permit' => UploadedFile::fake()->create('permit.pdf', 2, 'application/pdf'),
        ])->assertCreated()->assertJsonMissingPath('data.work_permit_path');

        $application = VendorProfile::where('user_id', $customer->id)->sole();
        Storage::disk('local')->assertExists($application->work_permit_path);
        $this->getJson(route('api.admin.applications.permit', $application))->assertForbidden();

        $this->signInAs(User::factory()->create(['role' => 'admin']));
        $this->getJson(route('api.admin.applications.permit', $application))->assertDownload(basename($application->work_permit_path));
        $this->putJson(route('api.admin.applications.rejected', $application))->assertOk();

        $this->signInAs($customer->refresh());
        $this->getJson(self::ENDPOINT)->assertOk()->assertJsonPath('data.status', 'rejected');
    }

    private function application(): array
    {
        return ['work_type' => 'Plumbing', 'experience_years' => 5, 'bio' => 'Residential plumbing repairs.'];
    }

    private function signInAs(User $user): void
    {
        Auth::forgetGuards();
        $this->actingAs($user->refresh(), 'web');
    }
}

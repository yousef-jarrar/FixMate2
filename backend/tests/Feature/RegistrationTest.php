<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_a_guest_can_register_and_sign_in_as_a_customer(): void
    {
        $fields = $this->registrationFields();
        $this->postJson('/register', $fields + ['role' => 'admin', 'status' => 'suspended'])
            ->assertCreated()->assertExactJson(['message' => 'Account created.']);

        $user = User::where('email', mb_strtolower($fields['email']))->sole();
        $this->assertSame('customer', $user->role);
        $this->assertSame('active', $user->status);
        $this->assertTrue(Hash::check($fields['password'], $user->password));

        $this->postJson('/register', $fields)->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/login', ['email' => $fields['email'], 'password' => $fields['password']])->assertOk();
        $this->getJson('/api/user')->assertOk()->assertJsonPath('role', 'customer');
    }

    public function test_registration_rejects_invalid_details(): void
    {
        $fields = $this->registrationFields();
        $this->postJson('/register', array_replace($fields, [
            'phone' => 'invalid', 'password_confirmation' => 'different', 'location' => 'Unknown city',
        ]))->assertUnprocessable()->assertJsonValidationErrors(['phone', 'password', 'location']);
        $this->assertFalse(User::where('email', mb_strtolower($fields['email']))->exists());
    }

    public function test_jordanian_technician_registration_requires_a_national_number_and_creates_a_pending_application(): void
    {
        $fields = $this->registrationFields() + ['account_type' => 'technician'];
        $application = $this->applicationFields() + ['nationality' => 'jordanian'];

        $this->postJson('/register', $fields + ['application' => $application])
            ->assertUnprocessable()->assertJsonValidationErrors('application.national_number');
        $this->assertFalse(User::where('email', mb_strtolower($fields['email']))->exists());

        $this->postJson('/register', $fields + ['application' => $application + ['national_number' => '1234567890']])
            ->assertCreated();
        $user = User::where('email', mb_strtolower($fields['email']))->sole();
        $profile = VendorProfile::where('user_id', $user->id)->sole();
        $this->assertSame('customer', $user->role);
        $this->assertSame('pending', $profile->application_status);
        $this->assertSame('1234567890', $profile->national_number);
        $this->assertNotSame('1234567890', $profile->getRawOriginal('national_number'));
    }

    public function test_foreign_technician_registration_requires_country_and_an_unexpired_private_permit(): void
    {
        Storage::fake('local');
        $fields = $this->registrationFields() + ['account_type' => 'technician'];
        $application = $this->applicationFields() + [
            'nationality' => 'non_jordanian',
            'permit_expiry_date' => now()->subDay()->toDateString(),
        ];

        $this->postJson('/register', $fields + ['application' => $application])
            ->assertUnprocessable()->assertJsonValidationErrors([
                'application.country_of_origin', 'application.permit_expiry_date', 'application.work_permit',
            ]);
        $this->assertFalse(User::where('email', mb_strtolower($fields['email']))->exists());

        $this->post('/register', $fields + ['application' => array_replace($application, [
            'country_of_origin' => 'Egypt',
            'permit_expiry_date' => now()->addMonth()->toDateString(),
            'work_permit' => UploadedFile::fake()->createWithContent('permit.pdf', "%PDF-1.4\n%%EOF"),
        ])], ['Accept' => 'application/json'])->assertCreated();
        $user = User::where('email', mb_strtolower($fields['email']))->sole();
        $profile = VendorProfile::where('user_id', $user->id)->sole();
        $this->assertSame('pending', $profile->application_status);
        $this->assertSame('Egypt', $profile->country_of_origin);
        Storage::disk('local')->assertExists($profile->work_permit_path);
        $this->assertArrayNotHasKey('work_permit_path', $profile->toArray());
    }

    private function applicationFields(): array
    {
        return ['work_type' => 'Electrical', 'experience_years' => 4, 'bio' => 'Home maintenance experience.'];
    }

    private function registrationFields(): array
    {
        return [
            'first_name' => 'Demo',
            'last_name' => 'Customer',
            'email' => 'Customer-'.bin2hex(random_bytes(5)).'@example.test',
            'phone' => '0791234567',
            'location' => 'Amman',
            'gender' => 'female',
            'password' => 'RegistrationTest123',
            'password_confirmation' => 'RegistrationTest123',
        ];
    }
}

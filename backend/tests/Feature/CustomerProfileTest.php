<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VendorProfile;
use App\Services\SiteImages;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class CustomerProfileTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_customer_edits_their_own_details_and_replaces_a_private_photo(): void
    {
        Storage::fake('local');
        $customer = User::factory()->create(['role' => 'customer', 'status' => 'active', 'password' => 'Test-pass123!']);
        $other = User::factory()->create(['role' => 'customer', 'status' => 'active']);
        $path = '/api/customer/profile';
        $data = [
            'first_name' => 'Maya',
            'last_name' => 'Test',
            'email' => 'maya-'.bin2hex(random_bytes(4)).'@example.test',
            'phone' => '0791234567',
            'location' => 'Amman',
            'area' => 'Jabal Amman',
        ];

        $this->getJson($path)->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs($customer, 'web');
        $this->postJson($path, $data)->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->postJson($path, array_replace($data, ['email' => $other->email, 'current_password' => 'Test-pass123!']))
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $photo = fn () => new UploadedFile(public_path('assets/demo/portfolio/plumbing.jpg'), 'photo.jpg', 'image/jpeg', null, true);
        $this->post($path, $data + ['current_password' => 'Test-pass123!', 'photo' => $photo(), 'id' => $other->id], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.id', $customer->id)->assertJsonPath('data.area', 'Jabal Amman');
        $oldPath = $customer->refresh()->profile_image;
        $this->assertNotNull($oldPath);
        Storage::disk('local')->assertExists($oldPath);
        $this->get($path.'/photo')->assertOk();
        $this->post($path, $data + ['photo' => $photo()], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('local')->assertMissing($oldPath);
        $this->getJson($path)->assertOk()->assertJsonPath('data.email', $data['email'])->assertJsonMissingPath('data.profile_image');
        Auth::forgetGuards();
        $this->actingAs($other, 'web');
        $this->getJson($path.'/photo')->assertNotFound();
    }

    public function test_technician_edits_personal_details_and_shows_the_uploaded_photo_on_the_published_profile(): void
    {
        Storage::fake('local');
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $offer->service->forceFill(['is_active' => true])->save();
        $vendor = $offer->vendor;
        $vendor->forceFill(['status' => 'active', 'password' => 'Test-pass123!'])->save();
        $approval = VendorProfile::forceCreate([
            'user_id' => $vendor->id, 'experience_years' => 2, 'bio' => 'Fixture',
            'work_type' => 'Electrical', 'application_status' => 'approved',
        ]);
        $path = '/api/vendor/profile';
        $public = '/api/site/technicians/'.$vendor->id;
        $photo = fn () => new UploadedFile(public_path('assets/demo/portfolio/plumbing.jpg'), 'fixture.jpg', 'image/jpeg', null, true);
        $fields = [
            'first_name' => 'Nour', 'last_name' => 'Test', 'email' => $vendor->email,
            'phone' => '0791234567', 'location' => 'Amman', 'area' => '',
        ];

        $this->getJson($path)->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs($vendor, 'web');
        $uploaded = $this->post($path, $fields + ['photo' => $photo(), 'id' => $booking->customer_id], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.id', $vendor->id)->assertJsonPath('data.first_name', 'Nour')
            ->assertJsonPath('data.phone', '0791234567')->assertJsonPath('data.area', null)
            ->assertJsonMissingPath('data.profile_image');
        $photoUrl = $uploaded->json('data.photo_url');
        $oldPath = $vendor->refresh()->profile_image;
        Storage::disk('local')->assertExists($oldPath);
        $this->get($photoUrl)->assertOk();
        $this->getJson('/api/user')->assertOk()->assertJsonPath('profile_photo_url', $photoUrl);
        $this->postJson($path, ['email' => 'changed@example.test'] + $fields)
            ->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->post($path, $fields + ['photo' => $photo()], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('local')->assertMissing($oldPath);

        Auth::forgetGuards();
        $this->actingAs($booking->customer, 'web');
        $this->getJson($path)->assertForbidden();
        $publicPhoto = $this->getJson($public)->assertOk()->assertJsonPath('name', 'Nour Test')
            ->assertJsonMissingPath('phone')->assertJsonMissingPath('email')->json('photo_url');
        $this->get($publicPhoto)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $approval->forceFill(['application_status' => 'pending'])->save();
        $this->get($publicPhoto)->assertNotFound();
    }

    public function test_cloud_profile_photo_is_only_signed_after_access_is_checked(): void
    {
        $customer = User::factory()->create(['role' => 'customer', 'status' => 'active']);
        $other = User::factory()->create(['role' => 'customer', 'status' => 'active']);
        $reference = 'cloudinary:fixmate/customer-photos/'.str_repeat('A', 32).'.png';
        $signedUrl = 'https://api.cloudinary.com/v1_1/example/image/download?expires_at=1234';
        $this->mock(SiteImages::class, function ($mock) use ($reference, $signedUrl) {
            $mock->shouldReceive('store')->once()->withArgs(fn ($photo, $folder, $authenticated) => $photo instanceof UploadedFile && $folder === 'customer-photos' && $authenticated)->andReturn($reference);
            $mock->shouldReceive('authenticatedPhoto')->once()->with($reference, 'customer-photos')
                ->andReturn(redirect()->away($signedUrl));
        });
        $path = '/api/customer/profile';
        $fields = [
            'first_name' => 'Cloud', 'last_name' => 'Fixture', 'email' => $customer->email,
            'phone' => '0791234567', 'location' => 'Amman', 'area' => 'Jabal Amman',
            'photo' => new UploadedFile(public_path('assets/fixmate/brand-icon.png'), 'avatar.png', 'image/png', null, true),
        ];
        $this->actingAs($customer, 'web')->post($path, $fields, ['Accept' => 'application/json'])->assertOk()
            ->assertJsonMissingPath('data.profile_image')->assertDontSee($signedUrl);
        $this->assertSame($reference, $customer->refresh()->profile_image);
        $this->get($path.'/photo')->assertRedirect($signedUrl);

        Auth::forgetGuards();
        $this->actingAs($other, 'web')->get($path.'/photo')->assertNotFound();
    }
}

<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Service;
use App\Models\User;
use App\Models\VendorService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class VendorServicesTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    private const ENDPOINT = '/api/vendor/services';

    public function test_vendor_suggestions_are_reviewed_before_publication_and_notify_the_vendor(): void
    {
        Storage::fake('public');
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        $catalogService = $this->catalogService();
        $endpoint = self::ENDPOINT.'/suggestions';
        $fields = [
            'category_id' => $catalogService->category_id,
            'name' => 'Check a water pressure regulator',
            'description' => 'Measure the inlet pressure and check the regulator.',
            'price' => '28.50',
            'duration_minutes' => 45,
        ];
        $photo = fn () => new UploadedFile(public_path('assets/fixmate/brand-icon.png'), 'offer.png', 'image/png', null, true);

        $this->actingAs($vendor, 'web');
        $this->postJson($endpoint, $fields)->assertUnprocessable()->assertJsonValidationErrors('image');
        $this->post($endpoint, $fields + ['image' => $photo()], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->assertJsonPath('data.price', '28.50')
            ->assertJsonPath('data.duration_minutes', 45);
        $approved = VendorService::where('vendor_id', $vendor->id)->sole();
        $this->assertDatabaseHas('services', ['id' => $approved->service_id, 'approval_status' => 'pending', 'suggested_by' => $vendor->id]);
        Storage::disk('public')->assertExists($approved->image);
        $this->get(route('api.vendor.services.image', $approved))->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->getJson('/api/site/offers/'.$approved->id)->assertNotFound();
        $this->post($endpoint, $fields + ['image' => $photo()], ['Accept' => 'application/json'])->assertConflict();
        $this->assertCount(1, Storage::disk('public')->allFiles('vendor-offer-images'));
        $second = $this->post($endpoint, ['name' => 'Inspect a roof tank'] + $fields + ['image' => $photo()], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->json('data.id');

        Auth::forgetGuards();
        $this->actingAs($admin, 'web')->getJson('/api/admin/service-requests?status=pending')->assertOk()
            ->assertJsonFragment(['id' => $approved->id, 'name' => $fields['name'], 'status' => 'pending'])
            ->assertJsonFragment(['id' => $second, 'name' => 'Inspect a roof tank', 'status' => 'pending']);
        $this->patchJson('/api/admin/service-requests/'.$approved->id, ['decision' => 'active'])->assertOk();
        $this->patchJson('/api/admin/service-requests/'.$second, ['decision' => 'rejected'])->assertUnprocessable()
            ->assertJsonValidationErrors('rejection_reason');
        $this->patchJson('/api/admin/service-requests/'.$second, ['decision' => 'rejected', 'rejection_reason' => 'Clarify the inspection.'])->assertOk();

        Auth::forgetGuards();
        $this->actingAs($vendor, 'web')->getJson(self::ENDPOINT)->assertOk()
            ->assertJsonFragment(['id' => $approved->id, 'status' => 'active'])
            ->assertJsonFragment(['id' => $second, 'status' => 'rejected', 'rejection_reason' => 'Clarify the inspection.']);
        $this->getJson('/api/site/offers/'.$approved->id)->assertOk();
        $this->getJson('/api/site/offers/'.$second)->assertNotFound();
        $this->getJson('/api/notifications', ['Accept-Language' => 'ar'])->assertOk()->assertJsonPath('unread', 2)
            ->assertJsonPath('data.0.title', 'لم تتم الموافقة على الخدمة')
            ->assertJsonPath('data.0.message', 'Inspect a roof tank · Clarify the inspection.')
            ->assertJsonPath('data.1.title', 'تمت الموافقة على الخدمة')
            ->assertJsonPath('data.1.message', $fields['name']);

        $rejected = VendorService::findOrFail($second);
        $revision = array_replace($fields, [
            'name' => 'Inspect the float valve inside a roof tank',
            'description' => 'Check the float valve and test the water shutoff.',
            'duration_minutes' => 60,
        ]);
        $this->getJson(self::ENDPOINT)->assertOk()
            ->assertJsonPath('data.0.can_resubmit_suggestion', true)
            ->assertJsonPath('data.0.category_id', $fields['category_id']);
        $this->patchJson($endpoint.'/'.$approved->id, $revision)->assertConflict();

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'vendor', 'status' => 'active']), 'web')
            ->patchJson($endpoint.'/'.$second, $revision)->assertNotFound();

        Auth::forgetGuards();
        $this->actingAs($vendor, 'web')->post($endpoint.'/'.$second, $revision + ['_method' => 'PATCH'], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.id', $second)->assertJsonPath('data.service_id', $rejected->service_id)
            ->assertJsonPath('data.status', 'pending')->assertJsonPath('data.rejection_reason', null)
            ->assertJsonPath('data.can_resubmit_suggestion', false);
        $this->patchJson($endpoint.'/'.$second, $revision)->assertConflict();
        $this->assertDatabaseHas('vendor_services', [
            'id' => $second, 'service_id' => $rejected->service_id, 'status' => 'pending',
            'duration_minutes' => 60, 'description' => $revision['description'], 'image' => $rejected->image,
        ]);
        $this->assertDatabaseHas('services', [
            'id' => $rejected->service_id, 'name' => $revision['name'], 'approval_status' => 'pending', 'rejection_reason' => null,
        ]);
        $this->assertSame(2, VendorService::where('vendor_id', $vendor->id)->count());
        $this->assertSame(2, Service::where('suggested_by', $vendor->id)->count());
        $this->getJson('/api/site/offers/'.$second)->assertNotFound();

        Auth::forgetGuards();
        $this->actingAs($admin, 'web')->getJson('/api/admin/service-requests?status=pending')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $second)->assertJsonPath('data.0.name', $revision['name']);
    }

    public function test_vendor_lists_only_their_own_offers(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $otherVendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $service = $this->catalogService();
        $suggestion = Service::forceCreate([
            'category_id' => $service->category_id,
            'suggested_by' => $vendor->id,
            'name' => 'Heater inspection',
            'description' => 'Inspect a water heater.',
            'image' => 'demo.jpg',
            'approval_status' => 'rejected',
        ]);
        $offer = [
            'vendor_id' => $vendor->id,
            'service_id' => $service->id,
            'description' => 'Install and test the heater.',
            'price' => '25.50',
            'duration_minutes' => 60,
            'image' => 'demo.jpg',
            'status' => 'active',
        ];
        $activeOffer = VendorService::forceCreate($offer);
        $rejectedOffer = VendorService::forceCreate(array_replace($offer, [
            'service_id' => $suggestion->id,
            'status' => 'rejected',
            'rejection_reason' => 'Clarify the scope of the inspection.',
        ]));
        VendorService::forceCreate(array_replace($offer, ['vendor_id' => $otherVendor->id]));

        $this->actingAs($vendor, 'web');
        $this->getJson(self::ENDPOINT.'?vendor_id='.$otherVendor->id)
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('pagination.total', 2)
            ->assertJsonPath('data.0.id', $rejectedOffer->id)
            ->assertJsonPath('data.0.status', 'rejected')
            ->assertJsonPath('data.0.rejection_reason', 'Clarify the scope of the inspection.')
            ->assertJsonPath('data.1.id', $activeOffer->id)
            ->assertJsonPath('data.1.service_id', $service->id)
            ->assertJsonPath('data.1.name', 'Water heater installation')
            ->assertJsonPath('data.1.price', '25.50')
            ->assertJsonPath('data.1.duration_minutes', 60)
            ->assertJsonPath('data.1.status', 'active')
            ->assertJsonMissingPath('data.1.vendor_id');
    }

    public function test_only_active_vendors_can_access_the_listing(): void
    {
        $this->getJson(self::ENDPOINT)->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'admin'], ['role' => 'vendor', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes), 'web');
            $this->getJson(self::ENDPOINT)->assertForbidden();
        }

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'vendor', 'status' => 'active']), 'web');
        $this->getJson(self::ENDPOINT)->assertOk()->assertJsonPath('data', []);
    }

    public function test_vendor_publishes_and_reactivates_one_offer_per_catalog_service(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $otherVendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $service = $this->catalogService();
        $fields = [
            'service_id' => $service->id,
            'price' => '25.50',
            'duration_minutes' => 60,
            'description' => 'Install and test the heater.',
        ];

        $this->actingAs($vendor, 'web');
        $this->postJson(self::ENDPOINT, $fields + ['image' => 'untrusted.jpg'])
            ->assertUnprocessable()->assertJsonValidationErrors('image');
        $this->postJson(self::ENDPOINT, $fields + [
            'vendor_id' => $otherVendor->id,
            'status' => 'pending',
        ])->assertCreated()
            ->assertJsonPath('data.name', $service->name)
            ->assertJsonPath('data.price', '25.50')
            ->assertJsonPath('data.status', 'active');

        $offer = VendorService::where('service_id', $service->id)->sole();
        $this->assertSame($vendor->id, $offer->vendor_id);
        $this->assertSame($service->image, $offer->image);
        $this->getJson(self::ENDPOINT)->assertOk()->assertJsonPath('data.0.id', $offer->id);
        $this->postJson(self::ENDPOINT, array_replace($fields, ['price' => '30.00']))->assertConflict();
        $this->assertSame('25.50', $offer->refresh()->price);

        $this->deleteJson(self::ENDPOINT.'/'.$offer->id)->assertNoContent();
        $this->postJson(self::ENDPOINT, array_replace($fields, ['price' => '30.00']))
            ->assertOk()->assertJsonPath('data.id', $offer->id)->assertJsonPath('data.price', '30.00')
            ->assertJsonPath('data.status', 'active');
        $this->assertSame(1, VendorService::where('service_id', $service->id)->count());

        Auth::forgetGuards();
        $this->actingAs($otherVendor, 'web');
        $this->postJson(self::ENDPOINT, $fields)->assertCreated();
        $this->assertSame(2, VendorService::where('service_id', $service->id)->count());
    }

    public function test_vendor_can_upload_and_replace_an_offer_photo(): void
    {
        Storage::fake('public');
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $service = $this->catalogService();
        $image = fn () => new UploadedFile(public_path('assets/fixmate/brand-icon.png'), 'offer.png', 'image/png', null, true);
        $fields = [
            'service_id' => $service->id, 'price' => '25.50',
            'description' => 'Test photo', 'image' => $image(),
        ];
        $result = $this->actingAs($vendor, 'web')->post(self::ENDPOINT, $fields, ['Accept' => 'application/json'])->assertCreated();
        $offer = VendorService::findOrFail($result->json('data.id'));
        $first = $offer->image;
        Storage::disk('public')->assertExists($first);
        $url = $result->json('data.image_url');
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');

        $this->post(self::ENDPOINT.'/'.$offer->id, ['_method' => 'PATCH', 'image' => $image()], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.id', $offer->id);
        $this->assertNotSame($first, $offer->refresh()->image);
        Storage::disk('public')->assertExists($offer->image);
        $this->getJson('/api/site/offers/'.$offer->id)->assertOk()->assertJsonPath('data.image_url', $url);
    }

    public function test_offer_requires_an_active_vendor_and_an_available_catalog_service(): void
    {
        $service = $this->catalogService();
        $fields = ['service_id' => $service->id, 'price' => '25.50', 'description' => 'Install and test the heater.'];
        $this->postJson(self::ENDPOINT, $fields)->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes), 'web');
            $this->postJson(self::ENDPOINT, $fields)->assertForbidden();
        }

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'vendor', 'status' => 'active']), 'web');
        $this->postJson(self::ENDPOINT, array_replace($fields, ['price' => '2.501', 'duration_minutes' => 4]))
            ->assertUnprocessable()->assertJsonValidationErrors(['price', 'duration_minutes']);
        $this->postJson(self::ENDPOINT, array_replace($fields, ['service_id' => PHP_INT_MAX]))
            ->assertUnprocessable()->assertJsonValidationErrors('service_id');

        foreach ([
            ['is_active' => false],
            ['is_active' => true, 'is_deleted' => true],
            ['is_deleted' => false, 'approval_status' => 'pending'],
        ] as $attributes) {
            $service->forceFill($attributes)->save();
            $this->postJson(self::ENDPOINT, $fields)->assertUnprocessable()->assertJsonValidationErrors('service_id');
        }

        $service->forceFill(['approval_status' => 'approved'])->save();
        $service->category()->update(['is_deleted' => true]);
        $this->postJson(self::ENDPOINT, $fields)->assertUnprocessable()->assertJsonValidationErrors('service_id');
        $this->assertFalse(VendorService::where('service_id', $service->id)->exists());
    }

    public function test_only_the_owner_can_edit_and_archive_an_offer_without_changing_its_booking(): void
    {
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $vendor = $offer->vendor->forceFill(['status' => 'active']);
        $vendor->save();
        $otherVendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $endpoint = self::ENDPOINT.'/'.$offer->id;

        $this->patchJson($endpoint, ['price' => '70.50'])->assertUnauthorized();
        $this->deleteJson($endpoint)->assertUnauthorized();

        Auth::forgetGuards();
        $this->actingAs($otherVendor, 'web');
        $this->patchJson($endpoint, ['price' => '70.50'])->assertNotFound();
        $this->deleteJson($endpoint)->assertNotFound();
        $this->assertSame('50.00', $offer->refresh()->price);

        Auth::forgetGuards();
        $this->actingAs($vendor, 'web');
        $this->patchJson($endpoint, ['price' => '0.001'])->assertUnprocessable()->assertJsonValidationErrors('price');
        $this->patchJson($endpoint, [
            'price' => '70.50',
            'description' => 'Inspect and replace the panel.',
            'duration_minutes' => 45,
            'vendor_id' => $otherVendor->id,
            'service_id' => PHP_INT_MAX,
            'status' => 'inactive',
        ])->assertOk()
            ->assertJsonPath('data.price', '70.50')
            ->assertJsonPath('data.description', 'Inspect and replace the panel.')
            ->assertJsonPath('data.duration_minutes', 45)
            ->assertJsonPath('data.service_id', $offer->service_id)
            ->assertJsonPath('data.status', 'active');
        $this->assertSame($vendor->id, $offer->refresh()->vendor_id);
        $this->patchJson($endpoint, ['duration_minutes' => null])->assertOk()
            ->assertJsonPath('data.duration_minutes', null)->assertJsonPath('data.price', '70.50');

        $this->deleteJson($endpoint)->assertNoContent();
        $this->deleteJson($endpoint)->assertNoContent();
        $this->patchJson($endpoint, ['price' => '80.00'])->assertConflict();
        $this->getJson(self::ENDPOINT)->assertOk()->assertJsonPath('data.0.status', 'inactive');
        $this->assertSame('50.00', $booking->refresh()->original_price);
        $this->assertSame($offer->id, $booking->vendorService->id);
    }

    public function test_suggestions_under_review_or_rejected_cannot_be_edited_or_archived_as_published_offers(): void
    {
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $vendor = $offer->vendor->forceFill(['status' => 'active']);
        $vendor->save();

        $this->actingAs($vendor, 'web');
        $endpoint = self::ENDPOINT.'/'.$offer->id;
        foreach (['pending', 'rejected'] as $status) {
            $offer->forceFill(['status' => $status])->save();
            $this->patchJson($endpoint, ['price' => '70.50'])->assertConflict();
            $this->deleteJson($endpoint)->assertConflict();
            $this->assertSame($status, $offer->refresh()->status);
        }
    }

    public function test_catalog_lists_only_services_the_current_vendor_can_publish(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $otherVendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $available = $this->catalogService();
        $unavailable = $this->catalogService();
        $archivedCategory = $this->catalogService();
        $archivedCategory->category()->update(['is_deleted' => true]);
        $alreadyOffered = $this->catalogService();
        $this->catalogService()->forceFill(['is_active' => false])->save();
        $this->catalogService()->forceFill(['is_deleted' => true])->save();
        $unavailable->forceFill(['approval_status' => 'pending'])->save();
        VendorService::forceCreate(['vendor_id' => $vendor->id, 'service_id' => $alreadyOffered->id, 'price' => '20.00', 'status' => 'active', 'image' => 'demo.jpg']);
        VendorService::forceCreate(['vendor_id' => $otherVendor->id, 'service_id' => $available->id, 'price' => '20.00', 'status' => 'active', 'image' => 'demo.jpg']);
        VendorService::forceCreate(['vendor_id' => $vendor->id, 'service_id' => $available->id, 'price' => '20.00', 'status' => 'inactive', 'image' => 'demo.jpg']);

        $endpoint = '/api/vendor/catalog-services';
        $this->getJson($endpoint)->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'customer']), 'web');
        $this->getJson($endpoint)->assertForbidden();

        Auth::forgetGuards();
        $this->actingAs($vendor, 'web');
        $this->getJson($endpoint.'?search=heater')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $available->id)
            ->assertJsonPath('data.0.category_name', $available->category->name)
            ->assertJsonMissingPath('data.0.image');
        $this->getJson($endpoint.'?search=roof')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($endpoint.'?search[]=heater')->assertUnprocessable()->assertJsonValidationErrors('search');
        $this->getJson($endpoint.'?include_unavailable=1')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $available->id, 'has_existing_offer' => false])
            ->assertJsonFragment(['id' => $alreadyOffered->id, 'has_existing_offer' => true]);
    }

    private function catalogService(): Service
    {
        $category = Category::create([
            'name' => 'Plumbing '.bin2hex(random_bytes(6)),
            'description' => 'Plumbing services.',
            'image' => 'demo.jpg',
        ]);

        return Service::forceCreate([
            'category_id' => $category->id,
            'name' => 'Water heater installation',
            'description' => 'Install a water heater.',
            'image' => 'demo.jpg',
            'approval_status' => 'approved',
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Favorite;
use App\Models\Review;
use App\Models\User;
use App\Models\VendorProfile;
use App\Support\JordanAreas;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class PublicSiteTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_home_shows_cover_images_and_only_approved_bookable_technicians(): void
    {
        $booking = $this->booking(['status' => 'completed', 'completed_at' => now()]);
        $offer = $booking->vendorService;
        $offer->vendor->forceFill(['status' => 'active', 'location' => 'Amman'])->save();
        $offer->service->forceFill(['is_active' => true])->save();
        $disk = Storage::fake('public');
        $photoPath = 'demo/vendors/sample.jpg';
        $disk->put($photoPath, file_get_contents(public_path('assets/demo/directory/category-electrical.jpg')));
        $offer->vendor->forceFill(['profile_image' => $photoPath])->save();
        $profile = VendorProfile::forceCreate([
            'user_id' => $offer->vendor_id, 'experience_years' => 2, 'bio' => 'Fixture',
            'work_type' => 'Electrical', 'work_permit_path' => 'private.pdf',
            'permit_expiry_date' => '2028-01-01', 'application_status' => 'approved',
        ]);
        $review = Review::forceCreate([
            'booking_id' => $booking->id, 'reviewer_id' => $booking->customer_id,
            'reviewed_user_id' => $offer->vendor_id, 'rating' => 4, 'is_active' => true,
        ]);
        $page = $this->getJson('/api/site/home', ['Accept-Language' => 'en'])->assertOk()
            ->assertJsonFragment(['id' => $offer->vendor_id, 'trade' => 'Electrical', 'location' => 'Amman'])
            ->assertJsonMissing(['work_permit_path' => 'private.pdf']);
        $this->assertLessThanOrEqual(6, count($page->json('categories')));
        $this->assertArrayHasKey('image_url', $page->json('categories.0'));
        $technician = collect($page->json('technicians'))->firstWhere('id', $offer->vendor_id);
        $this->assertNotNull($technician['photo_url']);
        $this->assertSame(4, $technician['rating']);
        $this->get($technician['photo_url'])->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $search = urlencode($technician['name']);
        $this->getJson('/api/site/technicians?search='.$search, ['Accept-Language' => 'en'])->assertOk()
            ->assertJsonFragment(['photo_url' => $technician['photo_url'], 'experience_years' => 2]);
        $this->getJson('/api/site/technicians/'.$offer->vendor_id, ['Accept-Language' => 'en'])->assertOk()
            ->assertJsonPath('photo_url', $technician['photo_url'])->assertJsonPath('location', 'Amman')
            ->assertJsonMissingPath('work_permit_path');

        $review->forceFill(['is_active' => false])->save();
        $unrated = $this->getJson('/api/site/home')->assertOk()->json('technicians');
        $this->assertNull(collect($unrated)->firstWhere('id', $offer->vendor_id)['rating']);
        $profile->forceFill(['application_status' => 'pending'])->save();
        $this->get($technician['photo_url'])->assertNotFound();
        $this->getJson('/api/site/home')->assertOk()->assertJsonMissing(['id' => $offer->vendor_id, 'trade' => 'Electrical']);
    }

    public function test_public_browsing_does_not_use_sign_in_attempts(): void
    {
        for ($count = 0; $count < 6; $count++) {
            $this->getJson('/api/site/offers')->assertOk();
        }

        $this->postJson('/login', [])->assertUnprocessable()->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_catalog_filters_apply_to_offers_and_category_results(): void
    {
        $booking = $this->booking(['status' => 'completed', 'completed_at' => now()]);
        $rated = $booking->vendorService;
        $cheaper = $this->booking()->vendorService;
        foreach ([[$rated, 'Nader', 60], [$cheaper, 'Rami', 35]] as [$offer, $firstName, $price]) {
            $offer->vendor->forceFill(['first_name' => $firstName, 'last_name' => 'CatalogTest', 'location' => 'Amman', 'status' => 'active'])->save();
            $offer->service->forceFill(['is_active' => true])->save();
            $offer->forceFill(['price' => $price])->save();
        }
        $review = Review::forceCreate([
            'booking_id' => $booking->id, 'reviewer_id' => $booking->customer_id,
            'reviewed_user_id' => $rated->vendor_id, 'rating' => 4, 'is_active' => true,
        ]);
        $amman = array_search('Amman', JordanAreas::names(), true);
        $aqaba = array_search('Aqaba', JordanAreas::names(), true);
        $filters = ['search' => 'CatalogTest', 'location' => $amman];
        $offers = '/api/site/offers?';
        $categories = '/api/site/categories?';

        $this->getJson($offers.http_build_query($filters + ['sort' => 'price_asc']))->assertOk()
            ->assertJsonPath('meta.total', 2)->assertJsonPath('data.0.id', $cheaper->id);
        $this->getJson($offers.http_build_query($filters + ['sort' => 'rating']))->assertOk()
            ->assertJsonPath('data.0.id', $rated->id)->assertJsonPath('data.0.rating', 4);
        $this->getJson($offers.http_build_query(['search' => 'Nader CatalogTest', 'location' => $amman]))->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $rated->id);
        $this->getJson($offers.http_build_query(['search' => 'CatalogTest', 'location' => $aqaba]))->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($categories.http_build_query($filters + ['sort' => 'price_desc']))->assertOk()
            ->assertJsonPath('total', 2)->assertJsonPath('data.0.id', $rated->service->category_id);
        $this->getJson($categories.http_build_query($filters + ['min_rating' => 4, 'max_price' => 60]))->assertOk()
            ->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $rated->service->category_id)->assertJsonPath('data.0.offer_count', 1);

        $review->forceFill(['is_active' => false])->save();
        $this->getJson($offers.http_build_query($filters + ['min_rating' => 4]))->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_guests_can_browse_only_published_offers_and_see_public_fields(): void
    {
        $offer = $this->booking()->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $image = 'https://res.cloudinary.com/demo/image/upload/v123/fixmate/services/panel.webp';
        $offer->service->forceFill(['is_active' => true, 'image' => $image])->save();
        $path = '/api/site/offers';

        $this->getJson($path.'?category='.$offer->service->category_id.'&search=Pan')->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $offer->id)
            ->assertJsonPath('data.0.image_url', $image)
            ->assertJsonMissingPath('data.0.email')->assertJsonMissingPath('data.0.vendor_id');
        $this->getJson($path.'/'.$offer->id)->assertOk()
            ->assertJsonPath('data.id', $offer->id)->assertJsonPath('data.image_url', $image)->assertJsonMissingPath('first_date');
        $this->getJson('/api/customer/offers/'.$offer->id.'/availability')->assertUnauthorized();
        $offer->forceFill(['status' => 'inactive'])->save();
        $this->getJson($path.'/'.$offer->id)->assertNotFound();
    }

    public function test_active_users_can_send_messages_to_the_existing_support_inbox(): void
    {
        $sender = User::factory()->create(['role' => 'customer', 'status' => 'active']);
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        $path = '/api/site/contact';
        $message = ['subject' => 'Help with an appointment', 'message' => 'Can I update my visit notes?'];

        $this->postJson($path, $message)->assertUnauthorized();
        Auth::forgetGuards();
        $this->actingAs($sender, 'web');
        $this->postJson($path, ['subject' => ''])->assertUnprocessable()->assertJsonValidationErrors(['subject', 'message']);
        $this->postJson($path, $message + ['sender_id' => $admin->id, 'status' => 'reviewed'])->assertCreated();
        $this->assertDatabaseHas('contact_messages', $message + ['sender_id' => $sender->id, 'status' => 'pending']);

        Auth::forgetGuards();
        $this->actingAs($admin, 'web');
        $this->getJson('/api/admin/messages')->assertOk()->assertJsonFragment(['subject' => $message['subject']]);
    }

    public function test_budget_filter_and_saved_state_only_include_the_current_customers_favorites(): void
    {
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['is_active' => true])->save();
        Favorite::create(['customer_id' => $booking->customer_id, 'vendor_service_id' => $offer->id]);
        $path = '/api/site/offers';
        $category = '?category='.$offer->service->category_id;

        $this->getJson($path.$category.'&min_price=51')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($path.$category.'&max_price=49')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson($path.$category.'&min_price=50&max_price=50')->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('saved_ids', []);
        $this->getJson($path.'/'.$offer->id)->assertOk()->assertJsonPath('saved', false);

        Auth::forgetGuards();
        $this->actingAs(User::findOrFail($booking->customer_id), 'web');
        $this->getJson($path.$category)->assertOk()->assertJsonPath('saved_ids', [$offer->id]);
        $this->getJson($path.'/'.$offer->id)->assertOk()->assertJsonPath('saved', true);
    }

    public function test_technician_directory_search_only_lists_bookable_vendors(): void
    {
        $offer = $this->booking()->vendorService;
        $offer->vendor->forceFill(['status' => 'active', 'first_name' => 'Directory', 'last_name' => 'Fixture'])->save();
        $offer->service->forceFill(['is_active' => true])->save();
        VendorProfile::forceCreate([
            'user_id' => $offer->vendor_id,
            'work_type' => 'حدادة ولحام منزلي',
            'experience_years' => 5,
            'bio' => 'Directory fixture',
            'application_status' => 'approved',
        ]);
        $path = '/api/site/technicians?search=Directory%20Fixture';

        $this->getJson($path)->assertOk()->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.name', 'Directory Fixture')
            ->assertJsonMissingPath('data.0.email')->assertJsonMissingPath('data.0.phone');
        $this->getJson($path.'&page=2')->assertOk()->assertJsonPath('data', []);
        $this->getJson($path.'&trade=metalwork', ['Accept-Language' => 'ar'])
            ->assertOk()->assertJsonPath('total', 1)->assertJsonPath('data.0.trade', 'حدادة ولحام');
        $this->getJson($path.'&trade=plumbing')->assertOk()->assertJsonPath('total', 0);
        $this->getJson('/api/site/technician-trades', ['Accept-Language' => 'en'])
            ->assertOk()->assertJsonFragment(['value' => 'metalwork', 'label' => 'Metalwork and welding']);

        $offer->forceFill(['status' => 'inactive'])->save();
        $this->getJson($path)->assertOk()->assertJsonPath('total', 0);
    }
}

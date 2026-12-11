<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\RapidRequest;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\VendorService;
use App\Support\JordanAreas;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class MarketplaceWorkflowTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_local_card_checkout_requires_both_confirmations_before_the_balance_can_be_paid(): void
    {
        $this->travelTo(Carbon::parse('2026-12-06 12:00:00', Booking::SCHEDULE_TIMEZONE));
        BookingSetting::setDepositPercentage(35);
        $booking = $this->booking([
            'status' => 'approved', 'approved_at' => now(), 'payment_deadline' => now()->addMinutes(30),
            'booking_date' => '2026-12-06', 'start_time' => '12:45:00', 'end_time' => '13:45:00',
        ]);
        $path = "/api/customer/bookings/{$booking->id}";
        $card = ['card_name' => 'FixMate test card', 'card_number' => '4242 4242 4242 4242'];
        $deposit = ['phase' => 'deposit', 'amount' => '17.50'] + $card;
        $balance = ['phase' => 'balance', 'amount' => '32.50'] + $card;

        $this->signIn($booking->customer, 'customer');
        $this->postJson($path.'/complete')->assertConflict();
        $this->postJson($path.'/checkout', ['card_number' => '0000000000000000'] + $deposit)
            ->assertUnprocessable()->assertJsonValidationErrors('card_number');
        $this->assertFalse($booking->payment()->exists());
        $this->postJson($path.'/checkout', $deposit)->assertOk()->assertJsonPath('status', 'paid');
        $this->postJson($path.'/checkout', $deposit)->assertOk();
        $this->getJson('/api/customer/bookings?booking='.$booking->id)->assertOk()
            ->assertJsonPath('data.0.paid_deposit_amount', '17.50')
            ->assertJsonPath('data.0.status', 'confirmed')
            ->assertJsonPath('data.0.can_confirm', true)
            ->assertJsonPath('data.0.can_pay_balance', false);
        $this->signIn($booking->vendorService->vendor, 'vendor');
        $this->getJson('/api/vendor/bookings')->assertOk()->assertJsonPath('data.0.can_complete', true);
        $this->signIn($booking->customer, 'customer');
        $this->postJson($path.'/checkout', $balance)->assertConflict();
        $this->postJson($path.'/complete')->assertNoContent();
        $this->postJson($path.'/checkout', $balance)->assertConflict();

        $this->signIn($booking->vendorService->vendor, 'vendor');
        $this->postJson("/api/vendor/bookings/{$booking->id}/complete")->assertNoContent();
        $this->getJson('/api/vendor/bookings')->assertOk()
            ->assertJsonPath('data.0.status', 'awaiting_balance')->assertJsonPath('data.0.balance_due', '32.50');
        $this->getJson('/api/vendor/wallet')->assertOk()->assertJsonCount(0, 'data');

        $this->signIn($booking->customer, 'customer');
        $this->getJson('/api/customer/bookings?booking='.$booking->id)->assertOk()
            ->assertJsonPath('data.0.status', 'awaiting_balance')
            ->assertJsonPath('data.0.can_pay_balance', true)
            ->assertJsonPath('data.0.balance_paid_at', null);
        $this->assertNull($booking->refresh()->completed_at);
        $this->postJson($path.'/review', ['rating' => 5])->assertConflict();
        $this->postJson($path.'/checkout', ['amount' => '31.50'] + $balance)->assertConflict();
        $this->postJson($path.'/checkout', $balance)->assertOk()->assertJsonPath('status', 'paid');
        $this->postJson($path.'/checkout', $balance)->assertConflict();
        $this->getJson('/api/customer/bookings?booking='.$booking->id)->assertOk()
            ->assertJsonPath('data.0.status', 'completed')
            ->assertJsonPath('data.0.balance_paid_amount', '32.50')
            ->assertJsonPath('data.0.can_pay_balance', false);
        $this->postJson($path.'/review', ['rating' => 4])->assertCreated();
        $this->getJson('/api/customer/bookings?booking='.$booking->id)->assertOk()
            ->assertJsonPath('data.0.reviewed', true)->assertJsonPath('data.0.customer_rating', 4);
        $this->signIn($booking->vendorService->vendor, 'vendor');
        $this->getJson('/api/vendor/bookings')->assertOk()
            ->assertJsonPath('data.0.status', 'completed')->assertJsonPath('data.0.balance_due', null)
            ->assertJsonPath('data.0.earnings.technician_net', '45.00');
        $this->getJson('/api/vendor/wallet')->assertOk()
            ->assertJsonPath('data.0.service_total', '50.00')
            ->assertJsonPath('data.0.platform_commission', 5)
            ->assertJsonPath('data.0.amount', '45.00')
            ->assertJsonPath('net_service_earnings', '45.00');
        foreach ([$booking->customer_id, $booking->vendorService->vendor_id] as $participant) {
            $this->assertDatabaseHas('notifications', [
                'booking_id' => $booking->id, 'user_id' => $participant, 'title' => 'Task completed and paid in full',
            ]);
        }
        $this->assertNotNull($booking->payment()->firstOrFail()->balance_paid_at);
        $this->assertSame(1, $booking->walletTransactions()->count());
        $this->signIn(User::factory()->create(), 'admin');
        $this->getJson("/api/admin/bookings/{$booking->id}")->assertOk()
            ->assertJsonPath('data.earnings.platform_commission', 5)->assertJsonPath('data.payment.remaining_amount', 0);
        $this->getJson('/api/admin/payments/'.$booking->payment->id)->assertOk()
            ->assertJsonPath('data.total_received', 50)->assertJsonPath('data.remaining_amount', 0)
            ->assertJsonPath('data.transactions.0.earnings.technician_net', '45.00');
    }

    public function test_demo_deposit_cancellation_expiry_and_commission_rules(): void
    {
        BookingSetting::setDepositPercentage(20);
        $approved = ['status' => 'approved', 'deposit_amount' => '10.00', 'approved_at' => now(), 'payment_deadline' => now()->addMinutes(30)];
        $late = $this->booking($approved);
        $vendorCancellation = $this->booking($approved);
        $early = $this->booking($approved);
        $completed = $this->booking($approved + ['booking_date' => '2020-01-01']);
        foreach ([$late, $early, $vendorCancellation, $completed] as $booking) {
            $this->signIn($booking->customer, 'customer');
            $this->postJson("/api/customer/bookings/{$booking->id}/checkout", $this->depositCard(10))->assertOk();
            $this->postJson("/api/customer/bookings/{$booking->id}/checkout", $this->depositCard(10))->assertOk();
            $this->assertSame('confirmed', $booking->refresh()->status);
        }

        $this->signIn($early->customer, 'customer');
        $this->postJson("/api/customer/bookings/{$early->id}/cancel")->assertNoContent();
        $this->assertDatabaseHas('bookings', ['id' => $early->id, 'cancellation_refund_amount' => 10]);

        $this->signIn($vendorCancellation->vendorService->vendor, 'vendor');
        $this->postJson("/api/vendor/bookings/{$vendorCancellation->id}/cancel")->assertNoContent();
        $this->assertDatabaseHas('payments', ['booking_id' => $vendorCancellation->id, 'status' => 'refunded']);
        $this->assertDatabaseHas('bookings', ['id' => $vendorCancellation->id, 'cancellation_refund_amount' => 10]);

        $this->travel(31)->minutes();
        $this->signIn($late->customer, 'customer');
        $this->postJson("/api/customer/bookings/{$late->id}/cancel")->assertNoContent();
        $this->assertDatabaseHas('bookings', ['id' => $late->id, 'cancellation_penalty' => 10, 'cancellation_refund_amount' => 0]);
        $this->assertDatabaseHas('wallet_transactions', ['booking_id' => $late->id, 'transaction_type' => 'refund_share', 'amount' => 10]);

        $unanswered = $this->booking(['created_at' => now()->subMinutes(16)]);
        $this->artisan('bookings:expire')->assertSuccessful();
        $this->artisan('bookings:expire')->assertSuccessful();
        $this->assertSame('expired', $unanswered->refresh()->status);
        $this->assertSame(1, Notification::where('user_id', $unanswered->customer_id)->count());

        $this->signIn($completed->vendorService->vendor, 'vendor');
        $this->postJson("/api/vendor/bookings/{$completed->id}/complete")->assertNoContent();
        $this->signIn($completed->customer, 'customer');
        $this->postJson("/api/customer/bookings/{$completed->id}/complete")->assertNoContent();
        $this->postJson("/api/customer/bookings/{$completed->id}/complete")->assertNoContent();
        $this->assertNull($completed->payment()->firstOrFail()->balance_paid_at);
        $this->postJson("/api/customer/bookings/{$completed->id}/checkout", [
            'phase' => 'balance', 'amount' => '40.00', 'card_name' => 'FixMate test card', 'card_number' => '4242 4242 4242 4242',
        ])->assertOk();
        $this->postJson("/api/customer/bookings/{$completed->id}/review", ['rating' => 5])->assertCreated();
        $this->assertDatabaseHas('payments', ['booking_id' => $completed->id, 'balance_paid_amount' => 40]);
        $this->assertDatabaseHas('wallet_transactions', ['booking_id' => $completed->id, 'transaction_type' => 'payout', 'amount' => 45]);
        $admin = User::factory()->create();
        $this->signIn($admin, 'admin');
        $this->getJson('/api/admin/wallet')->assertOk()->assertJsonPath('demo_earnings.platform', 5)
            ->assertJsonPath('demo_earnings.commission_percent', 10);
    }

    public function test_admin_deposit_updates_apply_to_unpaid_bookings_until_their_original_deadline(): void
    {
        BookingSetting::whereKey(BookingSetting::BOOKING_POLICY_ID)->delete();
        $approvedAt = now()->subMinute()->startOfSecond();
        $legacy = $this->booking([
            'status' => 'approved', 'approved_at' => $approvedAt,
            'payment_deadline' => $approvedAt->copy()->addMinutes(Booking::PAYMENT_MINUTES),
        ]);
        Notification::forceCreate([
            'user_id' => $legacy->customer_id, 'title' => 'Booking approved', 'message' => $legacy->service_name,
            'type' => 'booking', 'created_at' => $approvedAt,
        ]);
        $payable = $this->booking([
            'status' => 'approved', 'approved_at' => $approvedAt,
            'payment_deadline' => $approvedAt->copy()->addMinutes(Booking::PAYMENT_MINUTES),
        ]);

        $this->signIn($legacy->customer, 'customer');
        $this->getJson('/api/notifications')->assertOk()->assertJsonPath('data.0.booking.id', $legacy->id)
            ->assertJsonPath('data.0.booking.deposit_amount', null)->assertJsonPath('data.0.booking.can_pay', false);
        $this->postJson("/api/customer/bookings/{$legacy->id}/checkout", $this->depositCard(10))->assertConflict();

        $admin = User::factory()->create();
        $this->signIn($admin, 'admin');
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 20])->assertOk();
        $this->signIn($legacy->customer, 'customer');
        $this->getJson('/api/notifications')->assertOk()
            ->assertJsonPath('data.0.booking.deposit_amount', '10.00')->assertJsonPath('data.0.booking.can_pay', true);

        $this->signIn($admin, 'admin');
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 30])->assertOk();
        $this->signIn($payable->customer, 'customer');
        $this->postJson("/api/customer/bookings/{$payable->id}/checkout", $this->depositCard(10))->assertConflict();
        $this->postJson("/api/customer/bookings/{$payable->id}/checkout", $this->depositCard(15))->assertOk();
        $this->assertDatabaseHas('payments', ['booking_id' => $payable->id, 'amount' => '15.00', 'status' => 'paid']);

        $this->signIn($admin, 'admin');
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 40])->assertOk();
        $this->signIn($payable->customer, 'customer');
        $this->getJson('/api/customer/bookings?booking='.$payable->id)->assertOk()
            ->assertJsonPath('data.0.deposit_amount', '15.00')->assertJsonPath('data.0.can_pay', false);
        $this->signIn($legacy->customer, 'customer');
        $this->getJson('/api/notifications')->assertOk()->assertJsonPath('data.0.booking.deposit_amount', '20.00');
        $this->travel(30)->minutes();
        $this->getJson('/api/notifications')->assertOk()->assertJsonPath('data.0.booking.status', 'expired')
            ->assertJsonPath('data.0.booking.can_pay', false)->assertJsonPath('data.0.booking.can_cancel', false);
        $this->postJson("/api/customer/bookings/{$legacy->id}/checkout", $this->depositCard(10))->assertConflict();
        $this->postJson("/api/customer/bookings/{$legacy->id}/cancel")->assertConflict();
        $this->assertDatabaseMissing('payments', ['booking_id' => $legacy->id]);

        $this->signIn($legacy->vendorService->vendor, 'vendor');
        $this->getJson('/api/vendor/bookings')->assertOk()
            ->assertJsonPath('data.0.status', 'expired')->assertJsonPath('data.0.can_cancel', false);
        $this->postJson("/api/vendor/bookings/{$legacy->id}/cancel")->assertConflict();
    }

    public function test_favorites_and_ollama_only_suggest_published_catalog_offers(): void
    {
        $fixture = $this->booking();
        $offer = $fixture->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['is_active' => true])->save();
        $this->signIn($fixture->customer, 'customer');
        $this->putJson("/api/customer/favorites/{$offer->id}", ['saved' => true])->assertNoContent();
        $this->putJson("/api/customer/favorites/{$offer->id}", ['saved' => true])->assertNoContent();
        $this->getJson('/api/customer/favorites')->assertOk()->assertJsonCount(1, 'data');
        $this->putJson("/api/customer/favorites/{$offer->id}", ['saved' => false])->assertNoContent();
        $this->getJson('/api/customer/favorites')->assertOk()->assertJsonCount(0, 'data');

        Http::preventStrayRequests();
        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => json_encode([
            'in_scope' => true,
            'problem' => 'Electrical panel', 'analysis' => 'A technician should inspect it.', 'suggested_solutions' => [],
            'suggested_service_id' => $offer->service_id, 'confidence' => 'Medium',
        ])]])]);
        $this->postJson('/api/customer/diagnosis', ['problem' => 'The electrical panel has a fault.'])->assertOk()
            ->assertJsonPath('offers.0.id', $offer->id)->assertJsonPath('estimate_source', 'offers');

        VendorProfile::forceCreate([
            'user_id' => $offer->vendor_id, 'experience_years' => 2, 'bio' => 'Electrical technician',
            'work_type' => 'Electrical', 'work_permit_path' => 'test.pdf', 'permit_expiry_date' => '2028-01-01',
            'application_status' => 'approved', 'service_areas' => ['Amman'],
        ]);
        $areas = $this->getJson('/api/customer/diagnosis/areas', ['Accept-Language' => 'en'])->assertOk();
        $this->assertContains('Amman', array_column($areas->json(), 'label'));
        $problem = ['problem' => 'The electrical panel has a fault.'];
        $this->postJson('/api/customer/diagnosis', $problem + ['visit_area' => array_search('Jabal Amman', JordanAreas::names(), true)])
            ->assertOk()->assertJsonPath('offers.0.id', $offer->id);
        $this->postJson('/api/customer/diagnosis', $problem + ['visit_area' => array_search('Aqaba', JordanAreas::names(), true)])
            ->assertOk()->assertJsonPath('offers', []);
    }

    public function test_diagnosis_matches_city_and_neighborhood_and_ranks_by_shared_location(): void
    {
        $booking = $this->booking();
        $first = $booking->vendorService;
        $first->vendor->forceFill(['status' => 'active'])->save();
        $first->service->forceFill(['is_active' => true])->save();
        $offers = collect([['Khalda', 31.98, 70], ['Amman', 31.95, 25], ['Jubaiha', 31.981, 15]])->map(
            function (array $spec) use ($first) {
                [$area, $latitude, $price] = $spec;
                $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
                VendorProfile::forceCreate([
                    'user_id' => $vendor->id, 'experience_years' => 2, 'bio' => 'Electrical technician',
                    'work_type' => 'Electrical', 'work_permit_path' => 'test.pdf', 'permit_expiry_date' => '2028-01-01',
                    'application_status' => 'approved', 'service_areas' => [$area],
                    'base_latitude' => $latitude, 'base_longitude' => 35.85,
                ]);

                return VendorService::forceCreate([
                    'vendor_id' => $vendor->id, 'service_id' => $first->service_id, 'price' => $price,
                    'image' => 'demo.jpg', 'status' => 'active',
                ]);
            }
        );

        $diagnosis = [
            'in_scope' => true,
            'problem' => 'Faulty electrical panel', 'analysis' => 'Ask a technician to inspect it.', 'suggested_solutions' => [],
            'suggested_service_id' => $first->service_id,
        ];
        Http::fake(['*/api/chat' => function () use (&$diagnosis) {
            return Http::response(['message' => ['content' => json_encode($diagnosis)]]);
        }]);
        $this->signIn($booking->customer, 'customer');
        $path = '/api/customer/diagnosis';
        $city = array_search('Amman', JordanAreas::names(), true);
        $area = array_search('Khalda', JordanAreas::names(), true);
        $request = ['problem' => 'Panel fault', 'city' => $city];

        $this->postJson($path, $request + ['neighborhood' => $area])
            ->assertOk()->assertJsonCount(2, 'offers')->assertJsonPath('offers.0.id', $offers[0]->id)
            ->assertJsonPath('offers.0.distance_km', null)->assertJsonPath('offers.1.id', $offers[1]->id);
        $this->postJson($path, $request + ['neighborhood' => 'Khalda', 'latitude' => 31.949, 'longitude' => 35.85])
            ->assertOk()->assertJsonCount(2, 'offers')->assertJsonPath('offers.0.id', $offers[1]->id)
            ->assertJsonPath('offers.0.distance_km', 0)->assertJsonMissingPath('offers.0.latitude');
        $this->postJson($path, $request)->assertOk()->assertJsonCount(3, 'offers');

        $this->travel(61)->seconds();
        $offers[1]->vendor->vendorProfile->forceFill(['service_areas' => ['عَمَّان']])->save();
        $diagnosis['suggested_service_id'] = PHP_INT_MAX;
        $diagnosis['suggested_solutions'] = ['Request '.$first->service->name.'.'];
        $diagnosis['repair_steps'] = ['Ask a technician to inspect the panel.', 'Confirm the quote before repair.'];
        $diagnosis['confidence'] = 'Medium';
        $diagnosis['confidence_reason'] = 'The reported symptoms need an on-site inspection.';
        $diagnosis['estimated_cost_min'] = 20;
        $diagnosis['estimated_cost_max'] = 45;
        $this->postJson($path, $request + ['neighborhood' => $area])->assertOk()->assertJsonCount(2, 'offers')
            ->assertJsonPath('repair_steps.0', $diagnosis['repair_steps'][0])
            ->assertJsonPath('confidence_reason', $diagnosis['confidence_reason'])
            ->assertJsonPath('offers.0.id', $offers[0]->id)->assertJsonPath('offers.0.price_match', 'above')
            ->assertJsonPath('offers.0.coverage_match', 'neighborhood')
            ->assertJsonPath('offers.1.id', $offers[1]->id)->assertJsonPath('offers.1.price_match', 'within')
            ->assertJsonPath('offers.1.coverage_match', 'area');
        $this->postJson($path, $request)->assertOk()
            ->assertJsonPath('offers.1.id', $offers[2]->id)->assertJsonPath('offers.1.price_match', 'below');

        $first->service->forceFill(['name' => 'Electrical panel inspection'])->save();
        $diagnosis['suggested_service_id'] = $first->service_id;
        $stream = $this->postJson($path.'/live', [
            'problem' => 'Faulty electrical panel', 'city' => $city, 'neighborhood' => $area,
        ])->assertOk()->assertStreamed()->assertHeader('X-Accel-Buffering', 'no');
        [$preview, $final] = array_map(fn (string $line) => json_decode($line, true, flags: JSON_THROW_ON_ERROR),
            explode("\n", trim($stream->streamedContent())));

        $this->assertSame('offers', $preview['type']);
        $previewIds = array_column($preview['data']['offers'], 'id');
        $this->assertSame($offers[0]->id, $previewIds[0]);
        $this->assertContains($offers[1]->id, $previewIds);
        $this->assertNotContains($offers[2]->id, $previewIds);
        $this->assertEquals(70, (float) $preview['data']['offers'][0]['price']);
        $this->assertSame('result', $final['type']);
        $this->assertSame('Faulty electrical panel', $final['data']['problem']);
        $this->assertSame(45, $final['data']['cost_max']);
        $this->assertSame($diagnosis['repair_steps'], $final['data']['repair_steps']);
        $this->assertSame('Medium', $final['data']['confidence']);
    }

    public function test_live_diagnosis_bypasses_matching_and_ollama_for_an_urgent_hazard(): void
    {
        $this->signIn($this->booking()->customer, 'customer');
        Http::preventStrayRequests();
        Http::fake();
        $stream = $this->postJson('/api/customer/diagnosis/live', ['problem' => 'My house has a gas leak.'])
            ->assertOk()->assertStreamed();
        $event = json_decode(trim($stream->streamedContent()), true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame('result', $event['type']);
        $this->assertSame([], $event['data']['offers']);
        Http::assertNothingSent();
    }

    public function test_diagnosis_refuses_unrelated_requests_without_generating_a_repair_plan(): void
    {
        $this->signIn($this->booking()->customer, 'customer');
        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => '{"in_scope":false}']])]);

        $this->postJson('/api/customer/diagnosis', ['problem' => 'What is the capital of Canada?'])
            ->assertOk()->assertJsonPath('in_scope', false)->assertJsonPath('offers', [])
            ->assertJsonMissingPath('analysis')->assertJsonMissingPath('cost_min');

        $stream = $this->postJson('/api/customer/diagnosis/live', ['problem' => 'اكتبلي قصيدة عن المكيف'])
            ->assertOk()->assertStreamed();
        $event = json_decode(trim($stream->streamedContent()), true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame('result', $event['type']);
        $this->assertFalse($event['data']['in_scope']);
        Http::assertSentCount(1);
    }

    public function test_diagnosis_uses_the_description_language_or_the_interface_language_for_photo_only(): void
    {
        $this->signIn($this->booking()->customer, 'customer');
        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => json_encode([
            'in_scope' => true, 'problem' => 'Inspection', 'analysis' => 'Ask a qualified technician.',
            'suggested_solutions' => [],
        ])]])]);
        $path = '/api/customer/diagnosis';

        $this->postJson($path, ['problem' => 'The water faucet is leaking.'], ['Accept-Language' => 'ar'])->assertOk();
        $this->postJson($path, ['problem' => 'المكيف ضعيف التبريد AC'], ['Accept-Language' => 'en'])->assertOk();
        $image = UploadedFile::fake()->createWithContent('issue.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
        $this->post($path, ['image' => $image],
            ['Accept' => 'application/json', 'Accept-Language' => 'en'])->assertOk();

        $requests = Http::recorded()->map(fn (array $pair) => $pair[0]->data()['messages']);
        $this->assertStringContainsString('Preferred answer language: English', $requests[0][0]['content']);
        $this->assertStringContainsString('Preferred answer language: Arabic', $requests[1][0]['content']);
        $this->assertStringContainsString('Preferred answer language: English', $requests[2][0]['content']);
        $this->assertNotEmpty($requests[2][1]['images']);
    }

    public function test_diagnosis_sends_only_relevant_catalog_entries_and_resolves_photo_only_matches_locally(): void
    {
        $fixture = $this->booking();
        $offer = $fixture->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['name' => 'Air conditioner inspection', 'is_active' => true])->save();
        $unrelated = $this->booking()->vendorService;
        $unrelated->vendor->forceFill(['status' => 'active'])->save();
        $unrelated->service->forceFill(['name' => 'Electrical panel inspection', 'is_active' => true])->save();
        $this->signIn($fixture->customer, 'customer');
        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => json_encode([
            'in_scope' => true, 'problem' => 'Air conditioner inspection', 'analysis' => 'Check cooling.', 'visible_subject' => 'Air conditioner',
            'suggested_solutions' => ['Air conditioner inspection'], 'suggested_service_ids' => [$offer->service_id],
        ])]])]);
        $path = '/api/customer/diagnosis';

        $this->postJson($path, ['problem' => 'The air conditioner blows warm air.'])->assertOk()
            ->assertJsonPath('offers.0.id', $offer->id);
        $image = UploadedFile::fake()->createWithContent('issue.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
        $this->post($path, ['image' => $image], ['Accept' => 'application/json', 'Accept-Language' => 'en'])->assertOk()
            ->assertJsonPath('offers.0.id', $offer->id);

        $catalogs = Http::recorded()->map(fn (array $pair) => json_decode(explode("\nCatalog: ", $pair[0]->data()['messages'][0]['content'], 2)[1], true, flags: JSON_THROW_ON_ERROR));
        $this->assertArrayHasKey($offer->service_id, $catalogs[0]);
        $this->assertArrayNotHasKey($unrelated->service_id, $catalogs[0]);
        $this->assertLessThanOrEqual(6, count($catalogs[0]));
        $this->assertSame([], $catalogs[1]);
    }

    public function test_unavailable_diagnosis_still_shows_matching_published_prices(): void
    {
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['name' => 'Air conditioning inspection', 'is_active' => true])->save();
        Http::fake(['*/api/chat' => Http::failedConnection()]);
        $this->signIn($booking->customer, 'customer');
        $problem = 'The air conditioner runs but only blows warm air.';

        $this->postJson('/api/customer/diagnosis', ['problem' => $problem])
            ->assertOk()
            ->assertJsonPath('reported_problem', $problem)
            ->assertJsonPath('estimate_source', 'offers')
            ->assertJsonPath('confidence', null)
            ->assertJsonStructure(['repair_steps' => [0], 'offers' => [['price']]]);
    }

    public function test_diagnosis_removes_unsafe_cleaning_advice(): void
    {
        $this->signIn($this->booking()->customer, 'customer');
        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => json_encode([
            'in_scope' => true, 'problem' => 'Damp wall', 'analysis' => 'The source needs inspection.',
            'repair_steps' => ['Check the wall for leaks.', 'Mix bleach with vinegar.'],
        ])]])]);

        $this->postJson('/api/customer/diagnosis', ['problem' => 'The wall is damp.'])
            ->assertOk()->assertJsonPath('repair_steps', [
                'Check the wall for leaks.',
                'Have a qualified technician identify and fix the cause before cleaning or restoring the surface.',
            ]);
    }

    public function test_nearby_quick_request_notifies_matching_vendors_and_only_one_can_accept(): void
    {
        $this->travelTo(Carbon::parse('2026-12-07 09:00:00', Booking::SCHEDULE_TIMEZONE));
        $fixture = $this->booking(['status' => 'expired', 'booking_date' => '2020-01-01']);
        $offer = $fixture->vendorService;
        $offer->service->forceFill(['is_active' => true])->save();
        $first = $offer->vendor;
        $second = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $outside = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        $later = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        foreach ([$second, $outside, $later] as $vendor) {
            VendorService::forceCreate(['vendor_id' => $vendor->id, 'service_id' => $offer->service_id, 'price' => 50, 'image' => 'demo.jpg', 'status' => 'active']);
        }
        $area = array_search('Jabal Amman', JordanAreas::names(), true);
        foreach ([[$first, 'Amman', 31.95], [$second, $area, 31.99], [$outside, 'Aqaba', 32.0], [$later, 'Amman', 31.96]] as [$vendor, $coverage, $latitude]) {
            $vendor->forceFill(['status' => 'active'])->save();
            VendorProfile::forceCreate([
                'user_id' => $vendor->id, 'experience_years' => 2, 'bio' => 'Repair technician', 'work_type' => 'Electrical',
                'work_permit_path' => 'test.pdf', 'permit_expiry_date' => '2028-01-01', 'application_status' => 'approved',
                'service_areas' => [$coverage], 'base_latitude' => $latitude, 'base_longitude' => 35.93,
            ]);
            RecurringAvailability::forceCreate([
                'vendor_id' => $vendor->id, 'day_of_week' => 1,
                'start_time' => $vendor->is($later) ? '15:00:00' : '09:30:00',
                'end_time' => $vendor->is($later) ? '17:00:00' : '12:00:00', 'is_active' => true,
            ]);
        }
        BookingSetting::setDepositPercentage(20);
        $this->signIn(User::factory()->create(), 'admin');
        $this->putJson(route('api.admin.booking-settings.rapid-fee'), ['rapid_fee' => -1])->assertUnprocessable();
        $this->putJson(route('api.admin.booking-settings.rapid-fee'), ['rapid_fee' => '5.00'])->assertOk();
        $this->signIn($fixture->customer, 'customer');
        $this->putJson(route('api.admin.booking-settings.rapid-fee'), ['rapid_fee' => 0])->assertForbidden();
        $data = ['area' => $area, 'latitude' => 31.951, 'longitude' => 35.931, 'service_id' => $offer->service_id,
            'max_price' => 55, 'quoted_rapid_fee' => '5.00'];
        $this->postJson('/api/customer/dispatch/nearby', $data)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $offer->id)
            ->assertJsonPath('rapid_fee', '5.00')->assertJsonPath('data.0.total_price', '55.00')
            ->assertJsonPath('data.0.next_visit', '2026-12-07T09:30:00+03:00');
        $this->postJson('/api/customer/dispatch/nearby', array_replace($data, ['max_price' => '54.99']))->assertOk()->assertJsonCount(0, 'data');
        $this->postJson('/api/customer/dispatch', array_replace($data, ['latitude' => 25]))
            ->assertUnprocessable()->assertJsonValidationErrors('latitude');
        $this->postJson('/api/customer/dispatch', array_replace($data, ['quoted_rapid_fee' => '4.00']))->assertConflict();
        $id = $this->postJson('/api/customer/dispatch', $data)->assertCreated()->json('id');
        BookingSetting::setRapidFee('8.00');
        $this->getJson('/api/customer/dispatch?page=2')->assertOk()
            ->assertJsonCount(0, 'data')->assertJsonPath('active_request.id', $id);
        $this->postJson('/api/customer/dispatch', $data)->assertConflict();
        $this->assertSame(2, Notification::where('title', 'Quick repair request #'.$id)->count());
        $this->signIn($outside, 'vendor');
        $this->postJson('/api/vendor/dispatch/'.$id)->assertNotFound();
        $this->signIn($first, 'vendor');
        $this->getJson('/api/vendor/coverage')->assertOk()->assertJsonPath('profile.service_areas.0', 'Amman');
        $this->putJson('/api/vendor/coverage', ['service_areas' => ['عمان', $area], 'base_latitude' => 31.95, 'base_longitude' => 35.93])
            ->assertNoContent();
        $this->getJson('/api/vendor/coverage')->assertOk()->assertJsonPath('profile.service_areas.1', $area);
        $this->getJson('/api/vendor/dispatch?view=all')->assertOk()->assertJsonPath('open_count', 1)
            ->assertJsonPath('data.0.status', 'open')->assertJsonMissingPath('data.0.latitude')
            ->assertJsonMissingPath('data.0.customer');
        $booked = $this->postJson('/api/vendor/dispatch/'.$id)->assertOk()->json('booking_id');
        $this->assertDatabaseHas('bookings', ['id' => $booked, 'status' => 'approved', 'vendor_service_id' => $offer->id,
            'original_price' => '55.00', 'rapid_fee' => '5.00']);
        $demoCustomer = User::factory()->create(['email' => 'expired-test@dispatch-demo.fixmate.example']);
        $expired = RapidRequest::forceCreate(collect($data)->except('quoted_rapid_fee')->all()
            + ['customer_id' => $demoCustomer->id, 'expires_at' => now()->subMinute()]);
        $expired->offers()->attach($offer->id);
        $this->getJson('/api/vendor/dispatch?view=history')->assertOk()->assertJsonPath('open_count', 0)
            ->assertJsonPath('data.0.status', 'expired')->assertJsonPath('data.0.id', $expired->id)->assertJsonPath('data.0.example', true)
            ->assertJsonPath('data.1.status', 'accepted')->assertJsonPath('data.1.booking_id', $booked);
        $this->signIn($second, 'vendor');
        $this->postJson('/api/vendor/dispatch/'.$id)->assertConflict();
        $this->getJson('/api/vendor/dispatch?view=all')->assertOk()->assertJsonCount(0, 'data');
        $this->signIn($fixture->customer, 'customer');
        $this->getJson('/api/customer/dispatch')->assertOk()->assertJsonPath('active_request', null)
            ->assertJsonPath('data.0.booking_id', $booked)
            ->assertJsonPath('data.0.rapid_fee', '5.00')
            ->assertJsonPath('data.0.booking.deposit_amount', '11.00')->assertJsonPath('data.0.booking.can_pay', true);

        $admin = User::factory()->create();
        $this->signIn($admin, 'admin');
        $this->putJson(route('api.admin.booking-settings.deposit'), ['deposit_percentage' => 30])->assertOk();
        $this->signIn($fixture->customer, 'customer');
        $this->getJson('/api/customer/dispatch')->assertOk()->assertJsonPath('data.0.booking.deposit_amount', '16.50');
        $this->getJson('/api/customer/bookings?booking='.$booked)->assertOk()
            ->assertJsonPath('data.0.deposit_amount', '16.50');
        $this->postJson("/api/customer/bookings/{$booked}/checkout", $this->depositCard(16.50))->assertOk();
        $this->getJson('/api/customer/dispatch')->assertOk()->assertJsonPath('data.0.booking.can_pay', false)
            ->assertJsonPath('data.0.booking.payment_status', 'paid');
    }

    public function test_public_profile_only_shows_active_portfolio_and_completed_reviews(): void
    {
        Storage::fake('public');
        config(['cloudinary.image_driver' => 'local']);
        $booking = $this->booking(['status' => 'completed', 'completed_at' => now()]);
        $booking->payment()->create([
            'amount' => '50.00', 'payment_method' => 'simulated', 'status' => 'paid', 'paid_at' => now(),
        ]);
        $vendor = $booking->vendorService->vendor;
        $booking->vendorService->service->forceFill(['is_active' => true])->save();
        $this->signIn($booking->customer, 'customer');
        $this->postJson("/api/customer/bookings/{$booking->id}/review", ['rating' => 5, 'comment' => 'Done'])->assertCreated();
        $this->signIn($vendor, 'vendor');
        $this->post('/api/vendor/portfolio', [
            'name' => 'Fuse inspection', 'description' => 'Project photo',
            'photo' => new UploadedFile(public_path('assets/demo/portfolio/plumbing.jpg'), 'work.jpg', 'image/jpeg', null, true),
        ], ['Accept' => 'application/json'])->assertCreated();
        $path = '/api/site/technicians/'.$vendor->id;
        $profile = $this->getJson($path)->assertOk()->assertJsonPath('reviews.data.0.rating', 5)->assertJsonCount(1, 'projects');
        $this->get($profile->json('projects.0.images.0'))->assertOk();
        $this->deleteJson('/api/vendor/portfolio/'.$profile->json('projects.0.id'))->assertNoContent();
        $this->getJson($path)->assertOk()->assertJsonCount(0, 'projects');
        $this->get($profile->json('projects.0.images.0'))->assertNotFound();
    }

    private function signIn(User $user, string $role): void
    {
        $user->forceFill(['role' => $role, 'status' => 'active'])->save();
        Auth::forgetGuards();
        $this->actingAs($user, 'web');
    }

    private function depositCard(int|float $amount): array
    {
        return ['phase' => 'deposit', 'amount' => $amount, 'card_name' => 'FixMate test card', 'card_number' => '4242 4242 4242 4242'];
    }
}

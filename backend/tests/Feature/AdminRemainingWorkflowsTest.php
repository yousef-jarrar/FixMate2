<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Category;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminRemainingWorkflowsTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_admin_lists_share_access_rules_and_return_json(): void
    {
        $pages = ['services.index', 'service-requests.index', 'cancellations.index', 'refunds.index',
            'payments.index', 'wallet.index', 'reviews.index', 'messages.index'];
        foreach ($pages as $api) {
            $this->getJson(route('api.admin.'.$api))->assertUnauthorized();
        }
        $this->signIn(User::factory()->create());
        foreach ($pages as $api) {
            $this->getJson(route('api.admin.'.$api))->assertForbidden();
        }
        $this->signIn(User::factory()->create(['role' => 'admin', 'status' => 'suspended']));
        $this->getJson(route('api.admin.wallet.index'))->assertForbidden();
        $this->signIn();
        foreach ($pages as $api) {
            $this->getJson(route('api.admin.'.$api))->assertOk()
                ->assertHeader('Cache-Control', 'no-store, private')->assertJsonMissingPath('html')
                ->assertJsonStructure(['data', 'pagination']);
        }
    }

    public function test_catalog_supports_signed_in_uploads_search_retries_and_archives_links(): void
    {
        $this->signIn();
        Storage::fake('public');
        $category = $this->category();
        $url = route('api.admin.services.store');
        $fields = ['name' => 'Kitchen repair', 'description' => 'Inspect a damaged fixture', 'category_id' => $category->id];
        $this->postJson($url, $fields)->assertUnprocessable()->assertJsonValidationErrors('image');
        $image = UploadedFile::fake()->createWithContent('service.png', $this->png());
        $created = $this->post($url, $fields + ['image' => $image], ['Accept' => 'application/json'])
            ->assertCreated()->json('data');
        Storage::disk('public')->assertExists($created['image']);
        $this->get(route('api.admin.services.image', $created['id']))->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->getJson(route('api.admin.services.index', ['search' => $category->name, 'status' => 'active']))
            ->assertOk()->assertJsonPath('data.0.id', $created['id']);
        $this->getJson(route('api.admin.services.index', ['search' => 'damaged fixture']))
            ->assertOk()->assertJsonPath('data.0.id', $created['id']);
        $this->getJson(route('api.admin.services.index', ['search' => 'damaged fixture']))
            ->assertOk()->assertJsonPath('data.0.name', 'Kitchen repair')
            ->assertJsonPath('data.0.category_name', $category->name)
            ->assertJsonMissingPath('data.0.image')->assertJsonMissingPath('html');
        $archived = $this->category();
        $archived->forceFill(['is_deleted' => true])->save();
        $this->putJson(route('api.admin.services.update', $created['id']), array_replace($fields, ['category_id' => $archived->id]))
            ->assertUnprocessable()->assertJsonValidationErrors('category_id');
        $this->post(route('api.admin.services.update', $created['id']), array_replace($fields, [
            '_method' => 'PUT', 'name' => 'Kitchen installation',
        ]), ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.name', 'Kitchen installation');
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $this->putJson(route('api.admin.services.status', $created['id']), ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false);
        }
        $vendor = User::factory()->create(['role' => 'vendor']);
        $offer = DB::table('vendor_services')->insertGetId([
            'vendor_id' => $vendor->id, 'service_id' => $created['id'], 'price' => 12, 'image' => 'demo.jpg', 'status' => 'active',
        ]);
        $this->deleteJson(route('api.admin.services.destroy', $created['id']))->assertNoContent();
        $this->getJson(route('api.admin.services.index', ['search' => 'Kitchen installation']))->assertJsonPath('pagination.total', 0);
        $this->assertDatabaseHas('vendor_services', ['id' => $offer, 'service_id' => $created['id']]);
        $this->assertDatabaseHas('services', ['id' => $created['id'], 'is_deleted' => true]);
        $this->get(route('api.admin.services.image', $created['id']))->assertNotFound();
    }

    public function test_suggestion_approval_and_rejection_validate_linked_records_and_notify_once(): void
    {
        $this->signIn();
        $booking = $this->booking();
        $offer = $booking->vendorService;
        $this->getJson(route('api.admin.service-requests.index', ['search' => 'Panel']))->assertOk()->assertJsonPath('pagination.total', 0);
        $this->patchJson(route('api.admin.service-requests.decide', $offer), ['decision' => 'active'])->assertConflict();

        $service = $offer->service;
        $service->forceFill(['suggested_by' => $offer->vendor_id, 'approval_status' => 'pending'])->save();
        $offer->forceFill(['status' => 'pending'])->save();
        $filter = route('api.admin.service-requests.index', ['search' => 'Panel', 'status' => 'pending']);
        $this->getJson($filter)->assertOk()->assertJsonPath('data.0.id', $offer->id);
        $this->getJson(route('api.admin.service-requests.index', ['search' => 'Panel']))
            ->assertOk()->assertJsonPath('data.0.name', 'Panel')->assertJsonPath('data.0.status', 'pending');
        $service->category->forceFill(['is_deleted' => true])->save();
        $url = route('api.admin.service-requests.decide', $offer);
        $this->patchJson($url, ['decision' => 'active'])->assertConflict();
        $service->category->forceFill(['is_deleted' => false])->save();
        $this->patchJson($url, ['decision' => 'active'])->assertOk();
        $this->patchJson($url, ['decision' => 'active'])->assertConflict();
        $this->assertSame('active', $offer->fresh()->status);
        $this->assertSame('approved', $service->fresh()->approval_status);
        $this->assertSame(1, DB::table('notifications')->where(['user_id' => $offer->vendor_id, 'type' => 'service'])->count());

        $secondOffer = $this->booking()->vendorService;
        $secondService = $secondOffer->service;
        $secondService->forceFill(['suggested_by' => $secondOffer->vendor_id, 'approval_status' => 'pending'])->save();
        $secondOffer->forceFill(['status' => 'pending'])->save();
        $url = route('api.admin.service-requests.decide', $secondOffer);
        $this->patchJson($url, ['decision' => 'rejected'])->assertUnprocessable()->assertJsonValidationErrors('rejection_reason');
        $this->patchJson($url, ['decision' => 'rejected', 'rejection_reason' => 'Please clarify the work'])->assertOk();
        $this->assertDatabaseHas('services', ['id' => $secondService->id, 'approval_status' => 'rejected', 'rejection_reason' => 'Please clarify the work']);
        $this->assertDatabaseHas('vendor_services', ['id' => $secondOffer->id, 'status' => 'rejected', 'rejection_reason' => 'Please clarify the work']);
    }

    public function test_cancellation_history_archives_only_cancelled_bookings_and_preserves_payments(): void
    {
        $active = $this->booking(['service_name' => 'Cancellation test active']);
        $cancelled = $this->booking(['status' => 'cancelled', 'cancelled_at' => now(), 'cancellation_penalty' => '6.50']);
        $payment = $this->payment($cancelled);
        $this->signIn();
        $this->getJson(route('api.admin.cancellations.index'))->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $cancelled->id)->assertJsonPath('data.0.cancellation_penalty', '6.50');
        $this->deleteJson(route('api.admin.cancellations.destroy', $active))->assertNotFound();
        $this->deleteJson(route('api.admin.cancellations.destroy', $cancelled))->assertOk();
        $this->deleteJson(route('api.admin.cancellations.destroy', $cancelled))->assertNotFound();
        $this->assertSoftDeleted($cancelled);
        $this->assertDatabaseHas('payments', ['id' => $payment->id, 'booking_id' => $cancelled->id]);
        $this->getJson(route('api.admin.bookings.show', $cancelled))->assertOk();
    }

    public static function refundDecisions(): array
    {
        return [
            'accept standard refund' => [false, 'accepted', '17.50', 'refunded', 'refunded', 'refund_share', '3.75'],
            'reject standard refund' => [false, 'rejected', null, 'completed', 'paid', 'payout', '21.25'],
            'accept no-show refund' => [true, 'accepted', '25.00', 'refunded', 'refunded', null, null],
            'reject no-show refund' => [true, 'rejected', null, 'confirmed', 'paid', null, null],
        ];
    }

    #[DataProvider('refundDecisions')]
    public function test_refunds_apply_amounts_statuses_and_notifications_once(
        bool $noShow, string $decision, ?string $refundAmount, string $bookingStatus, string $paymentStatus, ?string $entry, ?string $entryAmount
    ): void {
        $this->signIn();
        $booking = $this->booking(['status' => 'objection_pending', 'service_name' => 'Refund window fixture']);
        $payment = $this->payment($booking);
        $refund = $this->refund($booking, ['is_no_show' => $noShow]);
        $this->getJson(route('api.admin.refunds.index', ['search' => 'Refund window fixture', 'status' => 'pending']))
            ->assertOk()->assertJsonPath('data.0.id', $refund->id)->assertJsonPath('data.0.settlement.base', 25);
        $url = route('api.admin.refunds.decide', $refund);
        $this->patchJson($url, ['decision' => 'invalid'])->assertUnprocessable();
        $this->patchJson($url, ['decision' => $decision])->assertOk();
        $this->patchJson($url, ['decision' => $decision])->assertConflict();
        $this->assertDatabaseHas('refund_requests', ['id' => $refund->id, 'status' => $decision, 'refund_amount' => $refundAmount]);
        $this->assertSame($bookingStatus, $booking->fresh()->status);
        $this->assertSame($paymentStatus, $payment->fresh()->status);
        $this->assertSame(2, DB::table('notifications')->where('type', 'refund')->whereIn('user_id', [$booking->customer_id, $booking->vendorService->vendor_id])->count());
        $this->assertSame($entry === null ? 0 : 1, WalletTransaction::where('booking_id', $booking->id)->count());
        if ($entry !== null) {
            $this->assertDatabaseHas('wallet_transactions', ['booking_id' => $booking->id, 'transaction_type' => $entry, 'amount' => $entryAmount]);
        }
    }

    public function test_refund_evidence_is_private_and_a_posted_wallet_entry_blocks_a_second_settlement(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('booking-evidence/photo.txt', 'private fixture');
        Storage::disk('local')->put('vendor-permits/permit.txt', 'separate fixture');
        $booking = $this->booking(['status' => 'objection_pending']);
        $this->payment($booking);
        $refund = $this->refund($booking, ['evidence_path' => 'booking-evidence/photo.txt']);
        $this->signIn($booking->customer);
        $this->getJson(route('api.admin.refunds.evidence', $refund))->assertForbidden();
        $this->patchJson(route('api.admin.refunds.decide', $refund), ['decision' => 'accepted'])->assertForbidden();
        $this->signIn();
        $this->getJson(route('api.admin.refunds.evidence', $refund))->assertDownload('photo.txt');
        $refund->update(['evidence_path' => 'vendor-permits/permit.txt']);
        $this->getJson(route('api.admin.refunds.evidence', $refund))->assertNotFound();
        $refund->update(['evidence_path' => 'booking-evidence/missing.txt']);
        $this->getJson(route('api.admin.refunds.evidence', $refund))->assertNotFound();
        $this->walletEntry($booking);
        $this->patchJson(route('api.admin.refunds.decide', $refund), ['decision' => 'accepted'])->assertConflict();
        $this->assertSame('pending', $refund->fresh()->status);
        $this->assertSame('paid', $booking->payment->status);
    }

    public function test_payment_filters_and_details_include_archived_bookings_and_recorded_balances(): void
    {
        $booking = $this->booking(['service_name' => 'Archived payment fixture']);
        $payment = $this->payment($booking);
        $this->walletEntry($booking);
        $booking->delete();
        $this->signIn();
        $this->getJson(route('api.admin.payments.index', [
            'q' => $booking->id, 'status' => 'paid', 'method' => 'card', 'from' => '2026-11-01', 'to' => '2026-11-30',
        ]))->assertOk()->assertJsonPath('data.0.id', $payment->id);
        $this->getJson(route('api.admin.payments.index', ['q' => $booking->id, 'from' => '2026-12-01']))
            ->assertOk()->assertJsonPath('pagination.total', 0);
        $this->getJson(route('api.admin.payments.show', $payment))->assertOk()->assertJsonPath('data.id', $payment->id)
            ->assertJsonPath('data.booking_id', $booking->id)->assertJsonPath('data.amount', '25.00')
            ->assertJsonPath('data.service_name', 'Archived payment fixture')
            ->assertJsonMissingPath('html')->assertJsonPath('data.booking_archived', true)
            ->assertJsonPath('data.transactions.0.amount', '21.25');
    }

    public function test_wallet_lists_newest_movements_and_links_archived_bookings(): void
    {
        $booking = $this->booking();
        $this->walletEntry($booking);
        for ($i = 0; $i < 16; $i++) {
            $this->walletEntry($booking, ['transaction_type' => 'adjustment', 'description' => 'Wallet fixture '.$i]);
        }
        $booking->delete();
        $this->signIn();
        $this->getJson(route('api.admin.wallet.index'))->assertOk()
            ->assertJsonPath('pagination.per_page', 15)->assertJsonPath('data.0.booking_id', $booking->id);
        $this->getJson(route('api.admin.wallet.index', ['page' => 2]))->assertOk()->assertJsonPath('pagination.current_page', 2);
        $this->getJson(route('api.admin.wallet.index'))->assertOk()
            ->assertJsonPath('data.0.description', 'Wallet fixture 15')->assertJsonPath('data.0.booking_id', $booking->id);
    }

    public function test_review_modification_and_confirmed_deletion_are_admin_only(): void
    {
        $booking = $this->booking();
        $review = DB::table('reviews')->insertGetId([
            'booking_id' => $booking->id, 'reviewer_id' => $booking->customer_id,
            'reviewed_user_id' => $booking->vendorService->vendor_id, 'rating' => 4, 'comment' => 'Review fixture', 'is_active' => true,
        ]);
        $this->signIn($booking->customer);
        $this->putJson(route('api.admin.reviews.update', $review), ['is_active' => false])->assertForbidden();
        $this->deleteJson(route('api.admin.reviews.destroy', $review))->assertForbidden();
        $this->signIn();
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $this->putJson(route('api.admin.reviews.update', $review), ['is_active' => false])->assertOk();
        }
        $this->assertDatabaseHas('reviews', ['id' => $review, 'is_active' => false]);
        $this->getJson(route('api.admin.reviews.index'))->assertOk()
            ->assertJsonPath('data.0.is_active', false)->assertJsonPath('data.0.comment', 'Review fixture');
        $this->putJson(route('api.admin.reviews.update', $review), ['is_active' => true])->assertOk();
        $this->assertDatabaseHas('reviews', ['id' => $review, 'is_active' => true]);
        $this->deleteJson(route('api.admin.reviews.destroy', $review))->assertOk();
        $this->assertDatabaseMissing('reviews', ['id' => $review]);
        $this->assertDatabaseHas('bookings', ['id' => $booking->id]);
    }

    public function test_messages_support_search_detail_and_idempotent_review_feedback(): void
    {
        $sender = User::factory()->create();
        $message = DB::table('contact_messages')->insertGetId([
            'sender_id' => $sender->id, 'subject' => 'Contact fixture', 'message' => 'Private message fixture', 'status' => 'pending',
        ]);
        $this->signIn($sender);
        $this->getJson(route('api.admin.messages.show', $message))->assertForbidden();
        $this->patchJson(route('api.admin.messages.update', $message))->assertForbidden();
        $this->signIn();
        $this->getJson(route('api.admin.messages.index', ['q' => $sender->email, 'status' => 'pending']))
            ->assertOk()->assertJsonPath('data.0.id', $message);
        $this->getJson(route('api.admin.messages.show', $message))->assertOk()->assertJsonPath('data.id', $message);
        $this->getJson(route('api.admin.messages.show', ['message' => $message]))->assertOk()
            ->assertJsonMissingPath('html')->assertJsonPath('data.message', 'Private message fixture')
            ->assertJsonPath('data.sender_email', $sender->email);
        $this->patchJson(route('api.admin.messages.update', $message))->assertOk();
        $reviewedAt = DB::table('contact_messages')->where('id', $message)->value('reviewed_at');
        $this->assertNotNull($reviewedAt);
        $this->patchJson(route('api.admin.messages.update', $message))->assertUnprocessable();
        $this->assertDatabaseHas('contact_messages', ['id' => $message, 'status' => 'reviewed', 'reviewed_at' => $reviewedAt]);
        $this->getJson(route('api.admin.messages.index', ['q' => $sender->email, 'status' => 'pending']))
            ->assertOk()->assertJsonPath('pagination.total', 0);
    }

    private function signIn(?User $user = null): void
    {
        Auth::forgetGuards();
        $this->actingAs(($user ?? User::factory()->create(['role' => 'admin']))->refresh(), 'web');
    }

    private function category(): Category
    {
        return Category::create(['name' => fake()->unique()->word().' '.bin2hex(random_bytes(4)), 'description' => 'Fixture', 'image' => 'demo.jpg']);
    }

    private function payment(Booking $booking): Payment
    {
        return Payment::create(['booking_id' => $booking->id, 'amount' => '25.00', 'status' => 'paid', 'payment_method' => 'card', 'paid_at' => '2026-11-20 12:00:00']);
    }

    private function refund(Booking $booking, array $attributes = []): RefundRequest
    {
        return RefundRequest::create($attributes + ['booking_id' => $booking->id, 'customer_id' => $booking->customer_id, 'status' => 'pending', 'reason' => 'Fixture objection']);
    }

    private function walletEntry(Booking $booking, array $attributes = []): WalletTransaction
    {
        return WalletTransaction::create($attributes + [
            'booking_id' => $booking->id, 'vendor_id' => $booking->vendorService->vendor_id, 'transaction_type' => 'payout', 'amount' => '21.25',
        ]);
    }

    private function png(): string
    {
        return base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
    }
}

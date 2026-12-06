<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Notification;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\VendorService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class CustomerWorkspaceTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_catalog_only_lists_bookable_offers_and_supports_filters_and_pagination(): void
    {
        $fixture = $this->booking();
        $offer = $this->publish($fixture);
        $category = $offer->service->category_id;
        $customer = $fixture->customer;
        $path = '/api/customer/offers';

        $this->getJson($path)->assertUnauthorized();
        $this->signIn($offer->vendor);
        $this->getJson($path)->assertForbidden();
        $this->signIn($customer);

        $this->getJson($path."?search=Pan&category={$category}")->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $offer->id)->assertJsonMissingPath('data.0.email');
        $this->getJson($path."?search=Pan&category={$category}&page=2")->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($path.'/'.$offer->id)->assertOk()->assertJsonPath('data.duration_minutes', 30);

        $offer->forceFill(['status' => 'inactive'])->save();
        $this->getJson($path.'/'.$offer->id)->assertNotFound();
        $this->getJson($path."?category={$category}")->assertOk()->assertJsonCount(0, 'data');

        $offer->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['is_active' => false])->save();
        $this->getJson($path.'/'.$offer->id)->assertNotFound();
    }

    public function test_customer_books_a_live_slot_and_sees_the_technician_decision(): void
    {
        $fixture = $this->booking(['booking_date' => '2020-01-01']);
        $offer = $this->publish($fixture);
        $customer = $fixture->customer;
        $other = User::factory()->create(['role' => 'customer', 'status' => 'active']);
        $date = today(Booking::SCHEDULE_TIMEZONE)->addWeek();
        $fixture->forceFill(['customer_id' => $other->id])->save();
        $window = RecurringAvailability::findOrFail($fixture->availability_id);
        $window->forceFill(['day_of_week' => $date->dayOfWeek, 'end_time' => '10:00:00', 'is_active' => true])->save();
        $path = '/api/customer/offers/'.$offer->id;
        BookingSetting::setDepositPercentage(20);

        $this->signIn($customer);
        $this->getJson($path.'/availability?date=2020-01-01')->assertUnprocessable()->assertJsonValidationErrors('date');
        $this->getJson($path.'/availability?date='.$date->toDateString())->assertOk()
            ->assertJsonPath('data.0.start_time', '08:00:00')->assertJsonPath('data.0.end_time', '08:30:00');

        $fields = [
            'date' => $date->toDateString(),
            'availability_id' => $window->id,
            'start_time' => '08:00:00',
            'quoted_price' => '50.00',
            'quoted_duration' => 30,
            'visit_area' => 'Jabal Amman',
            'visit_notes' => 'Use the main entry.',
            'visit_latitude' => 31.95,
            'visit_longitude' => 35.93,
        ];
        $this->postJson($path.'/bookings', array_replace($fields, ['quoted_price' => '1.00']))->assertConflict();
        $bookingId = $this->postJson($path.'/bookings', $fields + ['customer_id' => $other->id, 'status' => 'approved'])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->json('data.id');
        $this->postJson($path.'/bookings', $fields)->assertConflict();
        $this->assertDatabaseHas('bookings', ['id' => $bookingId, 'customer_id' => $customer->id, 'original_price' => '50.00', 'deposit_amount' => '10.00']);
        $this->assertTrue(Notification::where('user_id', $offer->vendor_id)->where('title', 'New booking request')->exists());

        $this->signIn($other);
        $this->getJson($path.'/availability?date='.$date->toDateString())->assertOk()->assertJsonPath('data.0.start_time', '08:30:00');
        $this->getJson('/api/customer/bookings')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $fixture->id);

        $this->signIn($offer->vendor);
        $this->getJson('/api/vendor/bookings')->assertOk()
            ->assertJsonPath('data.0.visit_area', 'Jabal Amman')->assertJsonPath('data.0.visit_notes', 'Use the main entry.')
            ->assertJsonPath('data.0.location', null);
        $this->patchJson('/api/vendor/bookings/'.$bookingId, ['status' => 'approved'])->assertNoContent();
        $this->getJson('/api/vendor/bookings')->assertOk()->assertJsonPath('data.0.can_cancel', true);

        $this->signIn($customer);
        $this->getJson('/api/customer/bookings?search=Pan')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $bookingId)->assertJsonPath('data.0.status', 'approved')
            ->assertJsonMissingPath('data.0.visit_notes');
        $this->getJson('/api/notifications')->assertOk()
            ->assertJsonPath('data.0.booking.id', $bookingId)
            ->assertJsonPath('data.0.booking.deposit_amount', '10.00')
            ->assertJsonPath('data.0.booking.can_pay', true)
            ->assertJsonPath('data.0.booking.can_cancel', true)
            ->assertJsonStructure(['data' => [['booking' => ['payment_deadline']]]]);
        $this->getJson('/api/customer/bookings?booking='.$bookingId)->assertOk()->assertJsonPath('data.0.id', $bookingId);
        $this->getJson('/api/customer/bookings?booking='.$fixture->id)->assertOk()->assertJsonCount(0, 'data');
        $this->postJson("/api/customer/bookings/{$bookingId}/checkout", [
            'phase' => 'deposit', 'amount' => 10, 'card_name' => 'FixMate test card', 'card_number' => '4242 4242 4242 4242',
        ])->assertOk();
        $this->signIn($offer->vendor);
        $this->getJson('/api/vendor/bookings')->assertOk()
            ->assertJsonPath('data.0.location', ['latitude' => 31.95, 'longitude' => 35.93]);
    }

    public function test_saved_booking_notifications_follow_the_current_inbox_language(): void
    {
        $booking = $this->booking();
        $vendor = $this->publish($booking)->vendor;

        foreach ([$booking->customer, $vendor] as $recipient) {
            Notification::create([
                'user_id' => $recipient->id,
                'booking_id' => $booking->id,
                'type' => 'booking',
                'title' => 'Task completed and paid in full',
                'message' => 'Booking #'.$booking->id.' · Fixture booking',
            ]);
            $this->signIn($recipient);
            $this->getJson('/api/notifications', ['Accept-Language' => 'ar'])->assertOk()
                ->assertJsonPath('data.0.message', 'الحجز رقم '.$booking->id.' · Fixture booking');
            $this->getJson('/api/notifications', ['Accept-Language' => 'en'])->assertOk()
                ->assertJsonPath('data.0.message', 'Booking #'.$booking->id.' · Fixture booking');
        }

        Notification::create([
            'user_id' => $booking->customer_id,
            'type' => 'booking',
            'title' => 'Booking #'.$booking->id.' expired',
            'message' => 'The deposit payment window ended. You can request another appointment.',
        ]);
        $this->signIn($booking->customer);
        $this->getJson('/api/notifications', ['Accept-Language' => 'ar'])->assertOk()
            ->assertJsonPath('data.0.title', 'انتهت مهلة الحجز رقم '.$booking->id);
        $this->getJson('/api/notifications', ['Accept-Language' => 'en'])->assertOk()
            ->assertJsonPath('data.0.title', 'Booking #'.$booking->id.' expired');
    }

    public function test_refund_and_quick_repair_notifications_are_translated_when_read(): void
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        Notification::create([
            'user_id' => $vendor->id,
            'type' => 'booking',
            'title' => 'Quick repair request #9',
            'message' => 'A matching request is available under Quick repairs for عمّان.',
        ]);
        Notification::create([
            'user_id' => $vendor->id,
            'type' => 'refund',
            'title' => 'تم قبول اعتراض العميل',
            'message' => 'تم اعتماد حصة 15% لك من الحجز رقم 42.',
        ]);

        $this->signIn($vendor);
        $this->getJson('/api/notifications', ['Accept-Language' => 'ar'])->assertOk()
            ->assertJsonPath('data.0.message', 'تم اعتماد حصة 15% لك من الحجز رقم 42.')
            ->assertJsonPath('data.1.title', 'طلب إصلاح سريع رقم 9');
        $this->getJson('/api/notifications', ['Accept-Language' => 'en'])->assertOk()
            ->assertJsonPath('data.0.title', 'Customer dispute approved')
            ->assertJsonPath('data.0.message', 'Your 15% share for booking #42 was approved.')
            ->assertJsonPath('data.1.title', 'Quick repair request #9')
            ->assertJsonPath('data.1.message', 'A matching request is available under Quick repairs for Amman.');
    }

    private function publish(Booking $fixture): VendorService
    {
        $offer = $fixture->vendorService;
        $offer->vendor->forceFill(['status' => 'active'])->save();
        $offer->service->forceFill(['is_active' => true, 'is_deleted' => false])->save();
        $offer->forceFill(['duration_minutes' => 30])->save();
        $fixture->customer->forceFill(['role' => 'customer', 'status' => 'active'])->save();

        return $offer;
    }

    private function signIn(User $user): void
    {
        Auth::forgetGuards();
        $this->actingAs($user, 'web');
    }
}

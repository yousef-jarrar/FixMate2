<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BookingSetting;
use App\Models\Payment;
use App\Models\RecurringAvailability;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\VendorService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class ReplacementBookingTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_customer_continues_a_vendor_cancellation_with_a_reviewed_summary_and_an_independent_deposit(): void
    {
        $this->travelTo(now(Booking::SCHEDULE_TIMEZONE)->setDate(2026, 12, 7)->setTime(8, 40));
        BookingSetting::setDepositPercentage(30);
        $original = $this->booking([
            'booking_date' => '2026-12-07', 'status' => 'confirmed', 'rapid_fee' => '5.00',
            'visit_area' => 'Khalda, Amman', 'visit_notes' => 'Water beneath the sink', 'deposit_amount' => '20.00',
        ]);
        Payment::create(['booking_id' => $original->id, 'status' => 'paid', 'amount' => '20.00', 'payment_method' => 'simulated']);
        $alternative = $this->alternative($original, 'عمان', '40.00');
        $this->alternative($original, 'إربد', '20.00');
        $this->actingAs($original->vendorService->vendor, 'web')
            ->postJson('/api/vendor/bookings/'.$original->id.'/cancel')->assertNoContent();

        Auth::forgetGuards();
        $path = '/api/customer/bookings/'.$original->id.'/replacement';
        $this->actingAs($original->customer, 'web');
        $this->getJson('/api/customer/bookings')->assertJsonPath('data.0.can_continue_request', true);
        $this->getJson('/api/notifications')->assertJsonPath('data.0.booking_replacement_available', true);
        $this->getJson($path)->assertOk()->assertJsonCount(1, 'data.options')
            ->assertJsonPath('data.payment_status', 'refunded')->assertJsonPath('data.refund_amount', '20.00')
            ->assertJsonPath('data.options.0.id', $alternative->id)->assertJsonPath('data.options.0.deposit', '12.00')
            ->assertJsonPath('data.options.0.appointment.date', '2026-12-07')
            ->assertJsonPath('data.options.0.appointment.start_time', '11:45:00');

        Http::fake(['*/api/chat' => Http::response(['message' => ['content' => '{"summary":"Check the leak below the sink."}']])]);
        $this->postJson($path.'/summary')->assertOk()->assertJsonPath('data.generated', true)
            ->assertJsonPath('data.summary', 'Check the leak below the sink.');
        Http::assertSent(fn ($request) => $request['model'] === config('services.fixmate_ai.model')
            && ! str_contains($request['messages'][1]['content'], $original->customer->email));

        $fields = [
            'offer_id' => $alternative->id, 'date' => '2026-12-07', 'start_time' => '11:45:00',
            'availability_id' => RecurringAvailability::where('vendor_id', $alternative->vendor_id)->sole()->id,
            'quoted_price' => '40.00', 'quoted_duration' => 60,
        ];
        $this->postJson($path, $fields)->assertUnprocessable()->assertJsonValidationErrors('replacement_summary');
        $summary = 'Customer confirmed the leak is under the kitchen sink.';
        $this->postJson($path, array_replace($fields, ['quoted_price' => '35.00']) + ['replacement_summary' => $summary])->assertConflict();
        $busy = $original->replicate()->forceFill([
            'customer_id' => User::factory()->create()->id, 'vendor_service_id' => $alternative->id,
            'availability_id' => $fields['availability_id'], 'start_time' => '11:45:00', 'end_time' => '12:45:00',
            'status' => 'confirmed',
        ]);
        $busy->save();
        $this->postJson($path, $fields + ['replacement_summary' => $summary])->assertConflict();
        $this->getJson($path)->assertJsonPath('data.options.0.appointment.start_time', '12:45:00');
        $fields['start_time'] = '12:45:00';
        $newId = $this->postJson($path, $fields + ['replacement_summary' => $summary])->assertCreated()->json('data.id');
        $this->postJson($path, $fields + ['replacement_summary' => $summary])->assertConflict();
        $this->getJson($path)->assertJsonPath('data.replacement_id', $newId);
        $this->assertDatabaseHas('bookings', [
            'id' => $newId, 'replacement_for_id' => $original->id, 'visit_area' => 'Khalda, Amman',
            'original_price' => '40.00', 'deposit_amount' => '12.00', 'rapid_fee' => '0.00', 'replacement_summary' => $summary,
        ]);
        $this->assertDatabaseMissing('payments', ['booking_id' => $newId]);
        $this->assertDatabaseHas('payments', ['booking_id' => $original->id, 'status' => 'refunded']);

        $checkout = '/api/customer/bookings/'.$newId.'/checkout';
        $card = [
            'phase' => 'deposit', 'amount' => '12.00',
            'card_name' => 'FixMate test card', 'card_number' => '4242 4242 4242 4242',
        ];
        $this->postJson($checkout, $card)->assertConflict();

        Auth::forgetGuards();
        $this->actingAs($alternative->vendor, 'web')->getJson('/api/vendor/bookings')->assertJsonPath('data.0.replacement_summary', $summary);
        $this->patchJson('/api/vendor/bookings/'.$newId, ['status' => 'approved'])->assertNoContent();

        Auth::forgetGuards();
        $this->actingAs($original->customer, 'web')->getJson('/api/customer/bookings?booking='.$newId)
            ->assertJsonPath('data.0.can_pay', true)->assertJsonPath('data.0.deposit_amount', '12.00');
        $this->postJson($checkout, $card)->assertOk()->assertJsonPath('status', 'paid');
        $this->postJson($checkout, $card)->assertOk()->assertJsonPath('status', 'paid');
        $this->assertSame(1, Payment::where('booking_id', $newId)->count());
        $this->assertDatabaseHas('payments', ['booking_id' => $newId, 'status' => 'paid', 'amount' => '12.00']);
        $this->assertDatabaseHas('payments', ['booking_id' => $original->id, 'status' => 'refunded', 'amount' => '20.00']);
        $this->getJson('/api/customer/bookings?booking='.$original->id)
            ->assertJsonPath('data.0.payment_status', 'refunded')->assertJsonPath('data.0.refund_amount', '20.00');
    }

    public function test_replacement_requires_ownership_and_vendor_cancellation_and_keeps_an_editable_fallback(): void
    {
        $original = $this->booking(['status' => 'cancelled', 'visit_area' => 'Khalda', 'visit_notes' => 'Original details']);
        $original->forceFill(['cancelled_by' => $original->customer_id])->save();
        $path = '/api/customer/bookings/'.$original->id.'/replacement';
        $this->actingAs($original->customer, 'web')->getJson($path)->assertConflict();
        $original->forceFill(['cancelled_by' => $original->vendorService->vendor_id])->save();
        Http::fake(['*/api/chat' => Http::response([], 503)]);
        $this->postJson($path.'/summary')->assertOk()->assertJsonPath('data.generated', false)->assertSee('Original details');
        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'customer', 'status' => 'active']), 'web')->getJson($path)->assertNotFound();
        $this->postJson($path.'/summary')->assertNotFound();
    }

    private function alternative(Booking $original, string $area, string $price): VendorService
    {
        $vendor = User::factory()->create(['role' => 'vendor', 'status' => 'active']);
        VendorProfile::forceCreate([
            'user_id' => $vendor->id, 'work_type' => 'Plumbing', 'experience_years' => 5, 'bio' => 'Test',
            'application_status' => 'approved', 'service_areas' => [$area],
        ]);
        RecurringAvailability::forceCreate([
            'vendor_id' => $vendor->id, 'day_of_week' => 1, 'start_time' => '09:00:00', 'end_time' => '14:00:00', 'is_active' => true,
        ]);

        return VendorService::forceCreate([
            'vendor_id' => $vendor->id, 'service_id' => $original->vendorService->service_id,
            'price' => $price, 'status' => 'active', 'image' => 'demo.jpg',
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ContactMessage;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminLocaleTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_public_language_switch_keeps_the_return_url_and_locale(): void
    {
        $login = route('login');
        $this->get($login)->assertOk()->assertSee('lang="ar" dir="rtl"', false);
        $this->from($login)->post(route('language.update', 'en'))->assertRedirect($login)->assertSessionHas('locale', 'en');
        $this->get($login)->assertOk()->assertSee('lang="en" dir="ltr"', false);
        $this->from($login)->post(route('language.update', 'ar'))->assertRedirect($login)->assertSessionHas('locale', 'ar');
        $this->get($login)->assertOk()->assertSee('lang="ar" dir="rtl"', false);
    }

    public function test_json_preserves_user_content_and_localizes_validation(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $this->actingAs($admin, 'web')->withSession(['locale' => 'en']);
        $booking = $this->booking(['service_description' => 'ملاحظة كتبها العميل']);
        $this->getJson(route('api.admin.bookings.show', $booking))->assertOk()
            ->assertJsonPath('data.payment', null)->assertJsonPath('data.service_description', $booking->service_description);
        $payment = Payment::create(['booking_id' => $booking->id, 'amount' => 15, 'status' => 'paid', 'payment_method' => 'simulated']);
        RefundRequest::create(['booking_id' => $booking->id, 'customer_id' => $booking->customer_id, 'status' => 'pending', 'reason' => 'Please review my appointment']);
        $message = ContactMessage::forceCreate(['sender_id' => $booking->customer_id, 'status' => 'pending', 'subject' => 'Fixture message', 'message' => 'نص رسالة العميل']);

        $this->getJson(route('api.admin.payments.show', $payment))->assertOk()->assertJsonPath('data.payment_method', 'simulated');
        $this->getJson(route('api.admin.refunds.index'))->assertOk()->assertJsonPath('data.0.reason', 'Please review my appointment');
        $this->getJson(route('api.admin.messages.show', $message))->assertOk()
            ->assertJsonPath('data.message', $message->message);

        config(['sanctum.stateful' => ['fixmate-frontend.test']]);
        $headers = ['Origin' => 'https://fixmate-frontend.test'];
        $invalid = route('api.admin.booking-settings.deposit');
        $this->putJson($invalid, ['deposit_percentage' => 101], $headers)->assertUnprocessable()
            ->assertJsonPath('errors.deposit_percentage.0', 'The deposit percentage field must be between 1 and 100.');
        $this->withSession(['locale' => 'ar'])->putJson($invalid, ['deposit_percentage' => 101], $headers)->assertUnprocessable()
            ->assertJsonPath('errors.deposit_percentage.0', 'يجب أن تكون قيمة حقل نسبة العربون بين 1 و100.');
    }

    public function test_known_catalog_labels_are_searchable_by_display_name_and_original_name(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $this->actingAs($admin, 'web')->withSession(['locale' => 'en']);
        $booking = $this->booking(['service_name' => 'فحص المقابس والقواطع']);
        Category::whereKey($booking->vendorService->service->category_id)->update(['name' => 'سلامة الكهرباء المنزلية']);

        $this->getJson(route('api.admin.categories.index', ['q' => 'electrical safety']), ['Accept-Language' => 'en'])->assertOk()->assertJsonPath('data.0.name_label', 'Home electrical safety');
        $this->getJson(route('api.admin.bookings.index', ['q' => 'breaker inspection']), ['Accept-Language' => 'en'])->assertOk()->assertJsonPath('data.0.service_name', 'Outlet and breaker inspection');
        $this->withSession(['locale' => 'ar']);
        $this->getJson(route('api.admin.categories.index', ['q' => 'electrical safety']))->assertOk()
            ->assertJsonPath('data.0.name_label', 'سلامة الكهرباء المنزلية');
        $this->getJson(route('api.admin.categories.index', ['q' => 'الكهرباء']))->assertOk()->assertJsonPath('data.0.name_label', 'سلامة الكهرباء المنزلية');
        $this->getJson(route('api.admin.bookings.index', ['q' => 'القواطع']))->assertOk()->assertJsonPath('data.0.service_name', 'فحص المقابس والقواطع');
    }
}

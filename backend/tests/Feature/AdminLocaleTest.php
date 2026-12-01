<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminLocaleTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_switch_keeps_current_url_and_locale_in_filtered_admin_fragments(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'first_name' => 'Locale Fixture'])->refresh();
        $this->actingAs($admin, 'web');
        $users = route('admin.admin.Users', ['search' => 'Locale Fixture']);

        $this->get($users)->assertOk()->assertSee('lang="ar" dir="rtl"', false)->assertSee('البحث عن مستخدم');
        $this->from($users)->post(route('language.update', 'en'))->assertRedirect($users)->assertSessionHas('locale', 'en');
        $this->get($users)->assertOk()->assertSee('lang="en" dir="ltr"', false)->assertSee('All roles')->assertSee('Administrator');
        $api = route('api.admin.users.index', ['search' => 'Locale Fixture']);
        $headers = ['Referer' => $users];
        $this->assertStringContainsString('Search for a user', $this->getJson($api, $headers)->assertOk()->json('html'));

        $this->from($users)->post(route('language.update', 'ar'))->assertRedirect($users)->assertSessionHas('locale', 'ar');
        $this->get($users)->assertOk()->assertSee('lang="ar" dir="rtl"', false)->assertSee('جميع الأدوار');
        $this->assertStringContainsString('البحث عن مستخدم', $this->getJson($api, $headers)->assertOk()->json('html'));
    }

    public function test_detail_labels_and_validation_are_localized_and_user_content_is_preserved(): void
    {
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $this->actingAs($admin, 'web')->withSession(['locale' => 'en']);
        $booking = $this->booking(['service_description' => 'ملاحظة كتبها العميل']);
        $url = route('admin.bookings.show', $booking);
        $this->get($url)->assertOk()->assertSee('No payment has been recorded.')
            ->assertSee('ملاحظة كتبها العميل')->assertDontSee('لا توجد دفعة مسجّلة.');

        $payment = Payment::create(['booking_id' => $booking->id, 'amount' => 15, 'status' => 'paid', 'payment_method' => 'simulated']);
        RefundRequest::create(['booking_id' => $booking->id, 'customer_id' => $booking->customer_id, 'status' => 'pending', 'reason' => 'Please review my appointment']);
        $message = DB::table('contact_messages')->insertGetId(['sender_id' => $booking->customer_id, 'status' => 'pending', 'subject' => 'Fixture message', 'message' => 'نص رسالة العميل']);

        $this->get(route('admin.payments.show', $payment))->assertOk()->assertSee('Payment details')->assertSee('Simulated')->assertDontSee('تجريبي');
        $this->get(route('admin.refunds.index'))->assertOk()->assertSee('Financial breakdown by decision')->assertSee('Please review my appointment');
        $this->get(route('admin.messages.show', $message))->assertOk()->assertSee('Message body')->assertSee('نص رسالة العميل');

        $headers = ['Referer' => route('admin.bookings.index')];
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
        DB::table('categories')->where('id', $booking->vendorService->service->category_id)->update(['name' => 'سلامة الكهرباء المنزلية']);

        $this->get(route('admin.categories', ['q' => 'electrical safety']))->assertOk()->assertSee('Home electrical safety');
        $this->get(route('admin.bookings.index', ['q' => 'breaker inspection']))->assertOk()->assertSee('Outlet and breaker inspection');
        $this->withSession(['locale' => 'ar']);
        $this->get(route('admin.categories', ['q' => 'الكهرباء']))->assertOk()->assertSee('سلامة الكهرباء المنزلية');
        $this->get(route('admin.bookings.index', ['q' => 'القواطع']))->assertOk()->assertSee('فحص المقابس والقواطع');
    }
}

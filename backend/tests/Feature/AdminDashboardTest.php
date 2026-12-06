<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\Review;
use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_dashboard_json_returns_counts_charts_and_paid_total(): void
    {
        $this->travelTo(now()->setDate(2026, 11, 30)->setTime(16, 0));
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $first = $this->booking(['status' => 'paid', 'created_at' => today()->subDays(6)]);
        $second = $this->booking(['created_at' => now()]);
        $older = $this->booking(['status' => 'completed', 'created_at' => today()->subDays(7)]);
        $archived = $this->booking(['status' => 'paid', 'created_at' => now()]);
        $archived->delete();

        foreach ([
            ['booking_id' => $first->id, 'amount' => '12.05', 'status' => 'paid'],
            ['booking_id' => $second->id, 'amount' => '20.00', 'status' => 'pending'],
            ['booking_id' => $older->id, 'amount' => '15.00', 'status' => 'refunded'],
            ['booking_id' => $archived->id, 'amount' => '30.00', 'status' => 'paid'],
        ] as $payment) {
            Payment::create($payment);
        }
        VendorProfile::forceCreate([
            'user_id' => $first->vendorService->vendor_id,
            'experience_years' => 4,
            'bio' => 'Dashboard fixture',
            'work_type' => 'Electrical repairs',
            'application_status' => 'pending',
            'applied_at' => today(),
            'created_at' => now(),
        ]);
        RefundRequest::create(['booking_id' => $older->id, 'customer_id' => $older->customer_id, 'reason' => '<b>Refund note</b>', 'status' => 'pending']);

        $payload = $this->actingAs($admin)->getJson(route('api.admin.dashboard'))->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->assertJsonPath('stats.users', 9)
            ->assertJsonPath('stats.vendors', 4)->assertJsonPath('stats.bookings', 3)
            ->assertJsonPath('stats.pendingVendors', 1)->assertJsonPath('stats.pendingRefunds', 1)
            ->assertJsonPath('bookingChart.labels', ['11/24', '11/25', '11/26', '11/27', '11/28', '11/29', '11/30'])
            ->assertJsonPath('bookingChart.values', [1, 0, 0, 0, 0, 0, 1])
            ->assertJsonPath('recent_applications.0.work_type', 'Electrical repairs')
            ->assertJsonPath('activity.refunds.data.0.reason', '<b>Refund note</b>')
            ->assertJsonPath('pendingServiceRequests', 0)
            ->assertJsonMissingPath('html')->assertJsonMissingPath('recent_applications.0.work_permit_path');

        $this->assertSame(42.05, (float) $payload->json('stats.paidAmount'));
        $this->assertSame(['pending' => 1, 'paid' => 1, 'completed' => 1], array_combine($payload->json('statusChart.labels'), $payload->json('statusChart.values')));
        $this->getJson(route('api.admin.dashboard.overview'))->assertOk()->assertExactJson($payload->json());
    }

    public function test_both_activity_dialogs_skip_the_preview_and_paginate_without_duplicates(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $first = $this->booking();
        for ($i = 1; $i <= 13; $i++) {
            $booking = $i === 1 ? $first : $first->replicate();
            if (! $booking->exists) {
                $booking->save();
            }
            Review::forceCreate([
                'booking_id' => $booking->id, 'reviewer_id' => $first->customer_id, 'reviewed_user_id' => $first->vendorService->vendor_id,
                'rating' => 4, 'comment' => "Review record $i.", 'created_at' => today(),
            ]);
            RefundRequest::forceCreate([
                'booking_id' => $booking->id, 'customer_id' => $first->customer_id,
                'reason' => "Refund record $i.", 'status' => 'pending', 'created_at' => today(),
            ]);
        }

        $preview = $this->getJson(route('api.admin.dashboard.overview'))->assertOk()
            ->assertJsonPath('activity.reviews.data.0.comment', 'Review record 13.')
            ->assertJsonPath('activity.refunds.data.0.reason', 'Refund record 13.')
            ->assertJsonPath('activity.reviews.has_more', true);
        foreach (['reviews' => 'Review', 'refunds' => 'Refund'] as $type => $label) {
            $field = $type === 'reviews' ? 'comment' : 'reason';
            $preview->assertJsonCount(2, "activity.$type.data")
                ->assertJsonPath("activity.$type.data.1.$field", "$label record 12.");
            $this->getJson(route('api.admin.dashboard.activity', $type))->assertOk()
                ->assertJsonMissingPath('html')->assertJsonCount(10, 'data')->assertJsonPath('next_page', 2)
                ->assertJsonPath("data.0.$field", "$label record 11.")->assertJsonPath("data.9.$field", "$label record 2.");
            $this->getJson(route('api.admin.dashboard.activity', ['type' => $type, 'page' => 2]))->assertOk()
                ->assertJsonCount(1, 'data')->assertJsonPath('next_page', null)->assertJsonPath("data.0.$field", "$label record 1.");
        }
    }

    public function test_empty_overview_and_admin_access_rules(): void
    {
        $this->get('/admin/dashboard')->assertRedirect(config('app.frontend_url').'/admin/dashboard');
        $this->get('/AdminDashboard')->assertRedirect(config('app.frontend_url').'/admin/dashboard');
        $this->getJson(route('api.admin.dashboard'))->assertUnauthorized();
        $this->getJson(route('api.admin.dashboard.overview'))->assertUnauthorized();
        $this->getJson(route('api.admin.dashboard.activity', 'reviews'))->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes)->refresh());
            $this->getJson(route('api.admin.dashboard'))->assertForbidden();
            $this->getJson(route('api.admin.dashboard.overview'))->assertForbidden();
            $this->getJson(route('api.admin.dashboard.activity', 'refunds'))->assertForbidden();
        }

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $overview = $this->getJson(route('api.admin.dashboard'))->assertOk()
            ->assertJsonPath('bookingChart.values', [0, 0, 0, 0, 0, 0, 0])
            ->assertJsonPath('activity.reviews.has_more', false);
        $this->assertSame(0.0, (float) $overview->json('stats.paidAmount'));
        $this->getJson('/api/admin/dashboard/activity/unknown')->assertNotFound();
    }
}

<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreatesBookings;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use CreatesBookings, DatabaseTransactions;

    public function test_web_and_api_show_the_original_counts_charts_and_paid_total(): void
    {
        $this->travelTo(now()->setDate(2026, 11, 30)->setTime(16, 0));
        $admin = User::factory()->create(['role' => 'admin'])->refresh();
        $first = $this->booking(['status' => 'paid', 'created_at' => today()->subDays(6)]);
        $second = $this->booking(['created_at' => now()]);
        $older = $this->booking(['status' => 'completed', 'created_at' => today()->subDays(7)]);
        $archived = $this->booking(['status' => 'paid', 'created_at' => now()]);
        $archived->delete();

        DB::table('payments')->insert([
            ['booking_id' => $first->id, 'amount' => '12.05', 'status' => 'paid'],
            ['booking_id' => $second->id, 'amount' => '20.00', 'status' => 'pending'],
            ['booking_id' => $older->id, 'amount' => '15.00', 'status' => 'refunded'],
            ['booking_id' => $archived->id, 'amount' => '30.00', 'status' => 'paid'],
        ]);
        DB::table('vendor_profiles')->insert([
            'user_id' => $first->vendorService->vendor_id,
            'experience_years' => 4,
            'bio' => 'Dashboard fixture',
            'work_type' => 'Electrical repairs',
            'application_status' => 'pending',
            'applied_at' => today(),
            'created_at' => now(),
        ]);
        DB::table('refund_requests')->insert(['booking_id' => $older->id, 'customer_id' => $older->customer_id, 'reason' => '<b>Refund note</b>', 'status' => 'pending']);

        $this->actingAs($admin)->get(route('admin.dashboard'))
            ->assertOk()->assertSee('42.05 JOD')->assertSee('Electrical repairs')
            ->assertSee('<b>Refund note</b>')->assertDontSee('<b>Refund note</b>', false)
            ->assertSee(route('admin.bookings.index'))->assertSee('data-admin-api-content', false)
            ->assertSee('id="main-content"', false);
        $this->get('/AdminDashboard')->assertOk()->assertSee('42.05 JOD');

        $payload = $this->getJson(route('api.admin.dashboard'))->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->assertJsonPath('stats.users', 9)
            ->assertJsonPath('stats.vendors', 4)->assertJsonPath('stats.bookings', 3)
            ->assertJsonPath('stats.pendingVendors', 1)->assertJsonPath('stats.pendingRefunds', 1)
            ->assertJsonPath('bookingChart.labels', ['11/24', '11/25', '11/26', '11/27', '11/28', '11/29', '11/30'])
            ->assertJsonPath('bookingChart.values', [1, 0, 0, 0, 0, 0, 1]);

        $this->assertSame(42.05, (float) $payload->json('stats.paidAmount'));
        $this->assertSame(['pending' => 1, 'paid' => 1, 'completed' => 1], array_combine($payload->json('statusChart.labels'), $payload->json('statusChart.values')));
        $this->assertStringContainsString('admin-sidebar', $payload->json('html'));
        $this->assertStringNotContainsString('<!doctype', $payload->json('html'));
        $this->assertStringNotContainsString('work_permit_path', $payload->json('html'));
    }

    public function test_both_activity_dialogs_skip_the_preview_and_paginate_without_duplicates(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $first = $this->booking();
        $row = $first->getAttributes();
        unset($row['id']);
        for ($i = 1; $i <= 13; $i++) {
            $id = $i === 1 ? $first->id : DB::table('bookings')->insertGetId($row);
            DB::table('reviews')->insert([
                'booking_id' => $id, 'reviewer_id' => $first->customer_id, 'reviewed_user_id' => $first->vendorService->vendor_id,
                'rating' => 4, 'comment' => "Review record $i.", 'created_at' => today(),
            ]);
            DB::table('refund_requests')->insert([
                'booking_id' => $id, 'customer_id' => $first->customer_id,
                'reason' => "Refund record $i.", 'status' => 'pending', 'created_at' => today(),
            ]);
        }

        $page = $this->get(route('admin.dashboard'))->assertOk();
        foreach (['reviews' => 'Review', 'refunds' => 'Refund'] as $type => $label) {
            $page->assertSee("$label record 13.")->assertSee("$label record 12.")->assertDontSee("$label record 11.");

            $activity = $this->getJson(route('api.admin.dashboard.activity', $type))->assertOk()
                ->assertJsonStructure(['html', 'next'])->assertSee("$label record 11.")->assertSee("$label record 2.")
                ->assertDontSee("$label record 13.")->assertDontSee("$label record 12.")->assertDontSee("$label record 1.");
            $this->assertSame(10, substr_count($activity->json('html'), 'admin-feed-item'));
            $this->getJson($activity->json('next'))->assertOk()->assertJsonPath('next', null)
                ->assertSee("$label record 1.")->assertDontSee("$label record 2.");

            $this->get(route('admin.dashboard.activity', $type))->assertOk()->assertJsonPath('html', $activity->json('html'));
        }
    }

    public function test_empty_overview_and_admin_access_rules(): void
    {
        $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
        $this->getJson(route('api.admin.dashboard'))->assertUnauthorized();
        $this->getJson(route('api.admin.dashboard.activity', 'reviews'))->assertUnauthorized();

        foreach ([['role' => 'customer'], ['role' => 'vendor'], ['role' => 'admin', 'status' => 'suspended']] as $attributes) {
            Auth::forgetGuards();
            $this->actingAs(User::factory()->create($attributes)->refresh())->get(route('admin.dashboard'))->assertForbidden();
            $this->getJson(route('api.admin.dashboard'))->assertForbidden();
            $this->getJson(route('api.admin.dashboard.activity', 'refunds'))->assertForbidden();
            $this->get(route('admin.dashboard.activity', 'reviews'))->assertForbidden();
        }

        Auth::forgetGuards();
        $this->actingAs(User::factory()->create(['role' => 'admin'])->refresh());
        $this->get(route('admin.dashboard'))->assertOk()->assertSee('0.00 JOD')->assertDontSee('data-open-dialog', false);
        $this->getJson(route('api.admin.dashboard'))->assertOk()->assertJsonPath('bookingChart.values', [0, 0, 0, 0, 0, 0, 0]);
        $this->getJson('/api/admin/dashboard/activity/unknown')->assertNotFound();
    }
}

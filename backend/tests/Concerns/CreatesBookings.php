<?php

namespace Tests\Concerns;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Support\Facades\DB;

trait CreatesBookings
{
    private function booking(array $attributes = []): Booking
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->create(['role' => 'vendor']);
        $category = DB::table('categories')->insertGetId(['name' => 'Electrical '.bin2hex(random_bytes(6)), 'description' => 'Test', 'image' => 'demo.jpg']);
        $service = DB::table('services')->insertGetId(['name' => 'Panel', 'description' => 'Test', 'image' => 'demo.jpg', 'category_id' => $category, 'approval_status' => 'approved']);
        $offer = DB::table('vendor_services')->insertGetId(['vendor_id' => $vendor->id, 'service_id' => $service, 'price' => '50.00', 'image' => 'demo.jpg', 'status' => 'active']);
        $slot = DB::table('recurring_availability')->insertGetId(['vendor_id' => $vendor->id, 'day_of_week' => 1, 'start_time' => '08:00:00', 'end_time' => '09:00:00']);
        $id = DB::table('bookings')->insertGetId(array_replace([
            'customer_id' => $customer->id,
            'vendor_service_id' => $offer,
            'availability_id' => $slot,
            'booking_date' => '2026-12-07',
            'start_time' => '08:00:00',
            'end_time' => '09:00:00',
            'service_name' => 'Fixture booking',
            'service_description' => 'Inspect circuit breakers',
            'original_price' => '50.00',
            'status' => 'pending',
        ], $attributes));

        return Booking::findOrFail($id);
    }
}

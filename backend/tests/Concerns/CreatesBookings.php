<?php

namespace Tests\Concerns;

use App\Models\Booking;
use App\Models\Category;
use App\Models\RecurringAvailability;
use App\Models\Service;
use App\Models\User;
use App\Models\VendorService;

trait CreatesBookings
{
    private function booking(array $attributes = []): Booking
    {
        $customer = User::factory()->create();
        $vendor = User::factory()->create(['role' => 'vendor']);
        $category = Category::create(['name' => 'Electrical '.bin2hex(random_bytes(6)), 'description' => 'Test', 'image' => 'demo.jpg']);
        $service = Service::forceCreate(['name' => 'Panel', 'description' => 'Test', 'image' => 'demo.jpg', 'category_id' => $category->id, 'approval_status' => 'approved']);
        $offer = VendorService::forceCreate(['vendor_id' => $vendor->id, 'service_id' => $service->id, 'price' => '50.00', 'image' => 'demo.jpg', 'status' => 'active']);
        $slot = RecurringAvailability::forceCreate(['vendor_id' => $vendor->id, 'day_of_week' => 1, 'start_time' => '08:00:00', 'end_time' => '09:00:00']);
        $booking = Booking::withoutTimestamps(fn () => Booking::forceCreate(array_replace([
            'customer_id' => $customer->id,
            'vendor_service_id' => $offer->id,
            'availability_id' => $slot->id,
            'booking_date' => '2026-12-07',
            'start_time' => '08:00:00',
            'end_time' => '09:00:00',
            'service_name' => 'Fixture booking',
            'service_description' => 'Inspect circuit breakers',
            'original_price' => '50.00',
            'status' => 'pending',
        ], $attributes)));

        return $booking->refresh();
    }
}

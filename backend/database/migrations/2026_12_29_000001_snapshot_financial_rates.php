<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('booking_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('service_commission')->default(10);
            $table->unsignedTinyInteger('rapid_commission')->default(30);
        });
        foreach (['bookings', 'rapid_requests'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                // Null identifies legacy records billed at 10% on the entire total.
                $table->unsignedTinyInteger('service_commission')->nullable();
                $table->unsignedTinyInteger('rapid_commission')->nullable();
            });
        }
        Schema::table('rapid_requests', fn (Blueprint $table) => $table->unsignedTinyInteger('deposit_percentage')->nullable());
    }

    public function down(): void
    {
        Schema::table('rapid_requests', fn (Blueprint $table) => $table->dropColumn('deposit_percentage'));
        foreach (['bookings', 'rapid_requests', 'booking_settings'] as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn(['service_commission', 'rapid_commission']));
        }
    }
};

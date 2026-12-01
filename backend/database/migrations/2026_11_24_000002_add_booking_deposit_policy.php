<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('booking_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->unsignedTinyInteger('deposit_percentage');
        });
        Schema::table('bookings', function (Blueprint $table) {
            $table->decimal('deposit_amount', 10, 2)->nullable();
        });
        Schema::table('refund_requests', function (Blueprint $table) {
            $table->boolean('is_no_show')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('refund_requests', fn (Blueprint $table) => $table->dropColumn('is_no_show'));
        Schema::table('bookings', fn (Blueprint $table) => $table->dropColumn('deposit_amount'));
        Schema::dropIfExists('booking_settings');
    }
};

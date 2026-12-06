<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendor_profiles', function (Blueprint $table) {
            $table->decimal('base_latitude', 8, 4)->nullable();
            $table->decimal('base_longitude', 8, 4)->nullable();
        });
        Schema::create('rapid_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('service_id')->constrained()->restrictOnDelete();
            $table->foreignId('booking_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('area', 100);
            $table->decimal('latitude', 9, 6);
            $table->decimal('longitude', 9, 6);
            $table->decimal('max_price', 10, 2);
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->index(['customer_id', 'expires_at']);
        });
        Schema::create('rapid_candidates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rapid_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vendor_service_id')->constrained()->cascadeOnDelete();
            $table->unique(['rapid_request_id', 'vendor_service_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rapid_candidates');
        Schema::dropIfExists('rapid_requests');
        Schema::table('vendor_profiles', fn (Blueprint $table) => $table->dropColumn(['base_latitude', 'base_longitude']));
    }
};

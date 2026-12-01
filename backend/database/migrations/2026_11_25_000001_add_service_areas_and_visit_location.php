<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendor_profiles', fn (Blueprint $table) => $table->json('service_areas')->nullable());
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('visit_area', 100)->nullable();
            $table->decimal('visit_latitude', 9, 6)->nullable();
            $table->decimal('visit_longitude', 9, 6)->nullable();
            $table->string('visit_notes', 255)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bookings', fn (Blueprint $table) => $table->dropColumn(['visit_area', 'visit_latitude', 'visit_longitude', 'visit_notes']));
        Schema::table('vendor_profiles', fn (Blueprint $table) => $table->dropColumn('service_areas'));
    }
};

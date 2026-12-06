<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rapid_repair_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->decimal('fee', 8, 2)->unsigned();
        });
        Schema::table('rapid_requests', fn (Blueprint $table) => $table->decimal('rapid_fee', 8, 2)->unsigned()->default(0));
        Schema::table('bookings', fn (Blueprint $table) => $table->decimal('rapid_fee', 8, 2)->unsigned()->default(0));
    }

    public function down(): void
    {
        Schema::table('bookings', fn (Blueprint $table) => $table->dropColumn('rapid_fee'));
        Schema::table('rapid_requests', fn (Blueprint $table) => $table->dropColumn('rapid_fee'));
        Schema::dropIfExists('rapid_repair_settings');
    }
};

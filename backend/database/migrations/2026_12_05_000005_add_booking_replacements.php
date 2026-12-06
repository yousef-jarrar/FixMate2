<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('replacement_for_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->text('replacement_summary')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('replacement_for_id');
            $table->dropColumn('replacement_summary');
        });
    }
};

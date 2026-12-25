<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rapid_requests', function (Blueprint $table) {
            $table->foreignId('target_offer_id')->nullable()->constrained('vendor_services')->nullOnDelete();
            $table->timestamp('declined_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('rapid_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('target_offer_id');
            $table->dropColumn('declined_at');
        });
    }
};

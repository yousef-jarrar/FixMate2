<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendor_profiles', function (Blueprint $table) {
            $table->string('nationality', 20)->nullable();
            $table->text('national_number')->nullable();
            $table->string('work_permit_path')->nullable()->change();
            $table->date('permit_expiry_date')->nullable()->change();
        });
    }

    public function down(): void
    {
        if (DB::table('vendor_profiles')->whereNull('work_permit_path')->orWhereNull('permit_expiry_date')->exists()) {
            throw new RuntimeException('Cannot restore mandatory permits while permit-free profiles exist.');
        }

        Schema::table('vendor_profiles', function (Blueprint $table) {
            $table->dropColumn(['nationality', 'national_number']);
            $table->string('work_permit_path')->nullable(false)->change();
            $table->date('permit_expiry_date')->nullable(false)->change();
        });
    }
};

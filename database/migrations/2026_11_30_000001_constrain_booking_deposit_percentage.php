<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE booking_settings ADD CONSTRAINT chk_booking_settings_deposit_percentage CHECK (deposit_percentage BETWEEN 1 AND 100)');
    }

    public function down(): void
    {
        $drop = DB::connection()->isMaria() ? 'DROP CONSTRAINT' : 'DROP CHECK';

        DB::statement("ALTER TABLE booking_settings {$drop} chk_booking_settings_deposit_percentage");
    }
};

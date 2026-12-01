<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE recurring_availability ADD CONSTRAINT chk_recurring_availability_time_order CHECK (start_time < end_time)');
    }

    public function down(): void
    {
        $drop = DB::connection()->isMaria() ? 'DROP CONSTRAINT' : 'DROP CHECK';

        DB::statement("ALTER TABLE recurring_availability {$drop} chk_recurring_availability_time_order");
    }
};

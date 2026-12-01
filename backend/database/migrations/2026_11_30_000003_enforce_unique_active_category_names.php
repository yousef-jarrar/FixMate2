<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('active_name')->nullable()->virtualAs('CASE WHEN is_deleted = 0 THEN name ELSE NULL END')
                ->unique('categories_active_name_unique');
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropUnique('categories_active_name_unique');
            $table->dropColumn('active_name');
        });
    }
};

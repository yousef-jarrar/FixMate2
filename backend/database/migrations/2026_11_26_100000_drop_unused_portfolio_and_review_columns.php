<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::table('portfolio_projects')->whereNotNull('project_url')->exists()
            || DB::table('reviews')->whereNotNull('image')->exists()) {
            throw new RuntimeException('Unused columns contain data. Review their contents before removing them.');
        }

        Schema::table('portfolio_projects', fn (Blueprint $table) => $table->dropColumn('project_url'));
        Schema::table('reviews', fn (Blueprint $table) => $table->dropColumn('image'));
    }

    public function down(): void
    {
        Schema::table('portfolio_projects', fn (Blueprint $table) => $table->string('project_url')->nullable());
        Schema::table('reviews', fn (Blueprint $table) => $table->string('image')->nullable());
    }
};

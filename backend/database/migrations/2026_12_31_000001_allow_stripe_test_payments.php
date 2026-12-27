<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->enum('payment_method', ['simulated', 'card', 'cash', 'stripe_test'])->nullable()->change();
        });
    }

    public function down(): void
    {
        DB::table('payments')->where('payment_method', 'stripe_test')->update(['payment_method' => 'simulated']);
        Schema::table('payments', function (Blueprint $table) {
            $table->enum('payment_method', ['simulated', 'card', 'cash'])->nullable()->change();
        });
    }
};

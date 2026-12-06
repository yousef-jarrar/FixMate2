<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('card_checkouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained()->restrictOnDelete();
            $table->string('phase', 10);
            $table->uuid('reference')->unique();
            $table->string('session_id')->nullable()->unique();
            $table->string('intent_id')->nullable()->unique();
            $table->unsignedInteger('amount_minor');
            $table->text('checkout_url')->nullable();
            $table->string('status', 20);
            $table->timestamp('checkout_expires_at');
            $table->timestamps();
            $table->index(['booking_id', 'phase', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('card_checkouts');
    }
};

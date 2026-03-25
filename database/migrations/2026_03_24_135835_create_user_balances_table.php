<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calendar_entry_id')->constrained()->cascadeOnDelete();
            $table->float('undertime')->nullable();
            $table->float('current_vl')->nullable();
            $table->float('current_fl')->nullable();
            $table->integer('used_vl')->nullable();
            $table->integer('used_fl')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_balances');
    }
};

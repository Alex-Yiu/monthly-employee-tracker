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
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('vl_balance', 8, 3)->default(0);
            $table->integer('used_vl')->nullable();

            // FL
            $table->decimal('fl_balance', 8, 3)->default(0);
            $table->integer('used_fl')->nullable();

            // SL
            $table->decimal('sl_balance', 8, 3)->default(0);
            $table->integer('used_sl')->default(0);

            // Undertime
            $table->decimal('undertime', 8, 3)->default(0);

            // Period
            $table->tinyInteger('month');
            $table->year('year');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_balances');
    }
};

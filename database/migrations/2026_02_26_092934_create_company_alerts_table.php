<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('company_alerts', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->enum('type', ['blue', 'red']);
            $table->text('remarks')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['date']); // ✅ only 1 alert per date
            $table->index(['date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_alerts');
    }
};
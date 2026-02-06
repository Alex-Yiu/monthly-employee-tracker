<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {
            $table->string('attachment_path')->nullable()->after('remarks');
            // Optional: drop old base64 columns if you no longer need them
            // $table->dropColumn(['file_name', 'file_base64']);
        });
    }

    public function down(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {
            $table->dropColumn('attachment_path');
            // Reverse if needed
        });
    }
};
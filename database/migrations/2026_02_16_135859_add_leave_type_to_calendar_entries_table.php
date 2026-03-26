<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {
            $table->string('leave_type')->nullable()->after('status'); // FL/VL except spl
            $table->string('leave_type_other')->nullable()->after('leave_type'); // SPL ( optional )
        });
    }

    public function down(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {
            $table->dropColumn(['leave_type', 'leave_type_other']);
        });
    }
};

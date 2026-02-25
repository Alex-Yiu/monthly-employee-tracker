<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {

            // ✅ Match DB: employee_id nullable
            if (Schema::hasColumn('calendar_entries', 'employee_id')) {
                $table->unsignedBigInteger('employee_id')->nullable()->change();
            }

            // ✅ Match DB: name NOT NULL
            if (Schema::hasColumn('calendar_entries', 'name')) {
                $table->string('name', 255)->nullable(false)->change();
            }

            // ✅ Match DB: status varchar(50) default 'other'
            if (Schema::hasColumn('calendar_entries', 'status')) {
                $table->string('status', 50)->default('other')->change();
            }

            // ✅ Ensure these exist (so migrations and DB match)
            if (!Schema::hasColumn('calendar_entries', 'original_file_name')) {
                $table->string('original_file_name')->nullable()->after('attachment_path');
            }

            if (!Schema::hasColumn('calendar_entries', 'file_name')) {
                $table->string('file_name')->nullable()->after('color');
            }

            if (!Schema::hasColumn('calendar_entries', 'file_base64')) {
                $table->longText('file_base64')->nullable()->after('file_name');
            }
        });
    }

    public function down(): void
    {
        // Rollback is intentionally conservative:
        // We avoid reverting nullability/defaults because it may break existing rows.
        // If you want strict rollback, tell me and I’ll write the reversible version.
        Schema::table('calendar_entries', function (Blueprint $table) {
            // no-op
        });
    }
};
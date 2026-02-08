<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
   public function up()
{
        Schema::table('activity_logs', function (Blueprint $table) {
            // DROP FK FIRST (important)
            if (Schema::hasColumn('activity_logs', 'actor_id')) {
                $table->dropForeign(['actor_id']);
                $table->dropColumn('actor_id');
            }

            // DROP old timestamp column if exists
            if (Schema::hasColumn('activity_logs', 'timestamp')) {
                $table->dropColumn('timestamp');
            }

            // ADD new columns
            if (!Schema::hasColumn('activity_logs', 'actor')) {
                $table->string('actor')->after('id');
            }

            if (!Schema::hasColumn('activity_logs', 'description')) {
                $table->text('description')->after('action');
            }

            if (!Schema::hasColumn('activity_logs', 'entry_id')) {
                $table->unsignedBigInteger('entry_id')->nullable()->after('description');
            }
        });
    }

    public function down()
{
        Schema::table('activity_logs', function (Blueprint $table) {
            if (Schema::hasColumn('activity_logs', 'actor')) {
                $table->dropColumn('actor');
            }

            if (Schema::hasColumn('activity_logs', 'description')) {
                $table->dropColumn('description');
            }

            if (Schema::hasColumn('activity_logs', 'entry_id')) {
                $table->dropColumn('entry_id');
            }

            if (!Schema::hasColumn('activity_logs', 'actor_id')) {
                $table->unsignedBigInteger('actor_id')->nullable();
            }

            if (!Schema::hasColumn('activity_logs', 'timestamp')) {
                $table->timestamp('timestamp')->nullable();
            }
        });
    }
};

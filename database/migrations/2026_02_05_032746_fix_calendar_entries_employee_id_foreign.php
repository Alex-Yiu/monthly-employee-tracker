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
        Schema::table('calendar_entries', function (Blueprint $table) {
            // Drop the existing (wrong) foreign key constraint
            // This is the name shown in your error message
            $table->dropForeign(['user_id']);

            // $table->dropForeign('calendar_entries_user_id_foreign');
            $table->renameColumn('user_id', 'employee_id');

            // Add the correct foreign key constraint
            $table->foreign('employee_id')
                ->references('id')
                ->on('users')
                ->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('calendar_entries', function (Blueprint $table) {
            // Reverse: drop the new foreign key we just added
            // $table->dropForeign(['employee_id']);

            $table->dropForeign(['employee_id']);
            $table->rename('employee_id', 'user_id');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }
};

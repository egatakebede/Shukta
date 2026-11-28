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
        Schema::table('reports', function (Blueprint $table) {
            $table->foreignId('reporter_id')->nullable()->after('id')->constrained('users')->nullOnDelete();
            $table->index(['reporter_id', 'submitted_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {

        Schema::table('reports', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reporter_id');
        });
    }
};

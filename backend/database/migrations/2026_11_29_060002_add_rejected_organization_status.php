<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_status_check');
        }

        Schema::table('organizations', function (Blueprint $table) {
            $table->string('status')->default('pending')->change();
        });
    }

    public function down(): void
    {
        DB::table('organizations')->where('status', 'rejected')->update(['status' => 'pending']);

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE organizations ADD CONSTRAINT organizations_status_check CHECK (status IN ('pending', 'approved', 'suspended'))");
        }

        Schema::table('organizations', function (Blueprint $table) {
            $table->enum('status', ['pending', 'approved', 'suspended'])->default('pending')->change();
        });
    }
};

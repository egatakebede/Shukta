<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['super_admin', 'admin', 'provider_staff'])->default('provider_staff')->after('password');
            $table->foreignId('organization_id')->nullable()->after('role')->constrained('organizations')->nullOnDelete();
            $table->boolean('is_active')->default(true)->after('organization_id');
            $table->text('mfa_secret')->nullable()->after('is_active');
            $table->timestamp('mfa_enabled_at')->nullable()->after('mfa_secret');
            $table->foreignId('invited_by')->nullable()->after('mfa_enabled_at')->constrained('users')->nullOnDelete();
            $table->timestamp('last_login_at')->nullable();
            $table->timestamp('deactivated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('organization_id');
            $table->dropConstrainedForeignId('invited_by');
            $table->dropColumn(['role', 'is_active', 'mfa_secret', 'mfa_enabled_at', 'last_login_at', 'deactivated_at']);
        });
    }
};

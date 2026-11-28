<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ussd_sessions', function (Blueprint $table) {
            $table->id();
            $table->string('session_id')->unique();
            $table->string('phone_hash', 64)->index();
            $table->unsignedInteger('current_step')->default(1);
            $table->json('state')->nullable();
            $table->enum('status', ['active', 'completed', 'abandoned', 'expired'])
                  ->default('active');
            $table->foreignId('report_id')->nullable()
                  ->constrained('reports')->nullOnDelete();
            $table->timestamp('started_at');
            $table->timestamp('last_activity_at');
            $table->timestamp('expires_at');
            $table->timestamps();

            $table->index(['status', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ussd_sessions');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('providers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->cascadeOnDelete();
            $table->string('name');
            $table->enum('service_type', ['legal_aid', 'counselling', 'medical', 'shelter', 'psychosocial']);
            $table->string('region');
            $table->string('zone')->nullable();
            $table->string('woreda')->nullable();
            $table->json('languages');
            $table->enum('capacity', ['available', 'limited', 'full'])->default('available');
            $table->timestamp('capacity_updated_at')->nullable();
            $table->string('opening_hours')->nullable();
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['service_type', 'region', 'is_active']);
            $table->index(['capacity', 'capacity_updated_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('providers');
    }
};

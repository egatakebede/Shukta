<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('case_code', 20)->unique();
            $table->string('case_code_hash', 64)->index();
            $table->string('case_secret_hash', 64)->index();

            $table->enum('channel', ['pwa', 'ussd', 'telegram']);

            $table->enum('abuse_type', [
                'physical', 'online', 'harassment', 'property', 'other',
            ])->nullable();

            $table->enum('age_band', [
                'under_18', '18_24', '25_39', '40_plus', 'unknown',
            ])->default('unknown');

            $table->string('region')->nullable();
            $table->string('zone')->nullable();
            $table->string('woreda')->nullable();
            $table->enum('language', ['am', 'om', 'sid', 'en'])->default('am');

            // Encrypted fields
            $table->text('description')->nullable();           // encrypted cast on model
            $table->text('reporter_name')->nullable();         // OPTIONAL, encrypted, B option

            $table->boolean('reporter_is_victim')->default(true);

            // Contact — encrypted, only set if she consents
            $table->enum('contact_method', ['call', 'sms', 'platform', 'none'])
                  ->default('none');
            $table->text('contact_phone')->nullable();         // encrypted cast on model
            $table->enum('safe_time', ['morning', 'afternoon', 'evening', 'any', 'none'])
                  ->default('none');

            // Channel identifiers (hashed for rate limiting)
            $table->string('phone_hash', 64)->nullable()->index();      // USSD
            $table->string('telegram_id_hash', 64)->nullable()->index(); // Telegram

            $table->enum('status', [
                'draft', 'submitted', 'referred', 'in_contact', 'closed', 'expired',
            ])->default('submitted');

            $table->timestamp('consent_given_at')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamp('retention_delete_at')->nullable()->index();

            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['abuse_type', 'region']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};

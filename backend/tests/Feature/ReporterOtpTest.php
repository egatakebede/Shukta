<?php

namespace Tests\Feature;

use App\Models\PlatformSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ReporterOtpTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.resend.key' => 'test-resend-key',
            'resend.from_email' => 'no-reply@example.com',
        ]);
    }

    public function test_reporter_registration_requires_email_otp_verification(): void
    {
        $getCode = $this->fakeResendAndCaptureCode();

        $this->postJson('/api/auth/register', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
        ])->assertOk()
            ->assertJsonMissingPath('token');

        $this->assertDatabaseMissing('users', ['email' => 'reporter@example.com']);
        $this->assertDatabaseHas('reporter_email_otps', [
            'email' => 'reporter@example.com',
            'purpose' => 'signup',
        ]);

        $this->postJson('/api/auth/register/verify', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
            'code' => $getCode(),
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated()
            ->assertJsonStructure(['token', 'user']);

        $user = User::query()->where('email', 'reporter@example.com')->firstOrFail();
        $this->assertSame('reporter', $user->role);
        $this->assertNotNull($user->email_verified_at);
        $this->assertDatabaseMissing('reporter_email_otps', [
            'email' => 'reporter@example.com',
            'purpose' => 'signup',
        ]);
    }

    public function test_reporter_registration_can_skip_otp_when_configured_for_a_demo(): void
    {
        config(['shukta.reporter_signup_otp_required' => false]);
        Http::fake();

        $this->postJson('/api/auth/register', [
            'name' => 'Demo Reporter',
            'email' => 'demo@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated()
            ->assertJsonStructure(['token', 'user'])
            ->assertJsonPath('user.role', 'reporter');

        $user = User::query()->where('email', 'demo@example.com')->firstOrFail();
        $this->assertNull($user->email_verified_at);
        $this->assertDatabaseMissing('reporter_email_otps', [
            'email' => $user->email,
            'purpose' => 'signup',
        ]);
        Http::assertNothingSent();
    }

    public function test_reporter_registration_uses_platform_email_settings(): void
    {
        PlatformSetting::setValue('mail_transport', 'resend');
        PlatformSetting::setValue('resend_api_key', 'platform-resend-key');
        PlatformSetting::setValue('mail_from_email', 'Shukta <verified@example.com>');
        Http::fake(['https://api.resend.com/*' => Http::response(['id' => 'email-id'], 200)]);

        $this->postJson('/api/auth/register', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
        ])->assertOk();

        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer platform-resend-key')
            && $request['from'] === 'Shukta <verified@example.com>');
    }

    public function test_reporter_can_reset_password_with_email_otp_and_existing_tokens_are_revoked(): void
    {
        config(['shukta.reporter_signup_otp_required' => false]);
        $reporter = User::factory()->create([
            'email' => 'reporter@example.com',
            'role' => 'reporter',
            'is_active' => true,
        ]);
        $reporter->createToken('existing-session');
        $getCode = $this->fakeResendAndCaptureCode();

        $this->postJson('/api/auth/forgot-password', [
            'email' => $reporter->email,
        ])->assertOk();

        $this->postJson('/api/auth/reset-password', [
            'email' => $reporter->email,
            'code' => $getCode(),
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ])->assertOk();

        $reporter->refresh();
        $this->assertTrue(Hash::check('new-password-123', $reporter->password));
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseMissing('reporter_email_otps', [
            'email' => $reporter->email,
            'purpose' => 'password_reset',
        ]);
    }

    public function test_reporter_otp_cannot_be_used_after_expiration(): void
    {
        $this->fakeResendAndCaptureCode();
        $this->postJson('/api/auth/register', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
        ])->assertOk();

        DB::table('reporter_email_otps')
            ->where('email', 'reporter@example.com')
            ->update(['expires_at' => now()->subMinute()]);

        $this->postJson('/api/auth/register/verify', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
            'code' => '000000',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertUnprocessable();

        $this->assertDatabaseMissing('users', ['email' => 'reporter@example.com']);
    }

    private function fakeResendAndCaptureCode(): \Closure
    {
        $code = null;
        Http::fake(function ($request) use (&$code) {
            preg_match('/[0-9]{6}/', $request->data()['text'] ?? '', $matches);
            $code = $matches[0] ?? null;

            return Http::response(['id' => 'email-id'], 200);
        });

        return function () use (&$code): string {
            $this->assertNotNull($code);

            return $code;
        };
    }
}

<?php

namespace Tests\Feature;

use App\Models\CaseEvent;
use App\Models\Consent;
use App\Models\EvidenceFile;
use App\Models\Organization;
use App\Models\Provider;
use App\Models\Report;
use App\Models\User;
use App\Models\UssdSession;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->withoutMiddleware(PreventRequestForgery::class);
    }

    public function test_the_application_returns_a_successful_response(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
    }

    public function test_report_create_page_is_available(): void
    {
        $this->get(route('reports.create'))
            ->assertOk()
            ->assertSee('Submit report')
            ->assertSee('Required')
            ->assertSee('Optional');
    }

    public function test_web_report_submission_shows_confirmation_without_optional_contact_time(): void
    {
        $this->post(route('reports.store'), [
            'language' => 'en',
            'abuse_type' => 'other',
            'reporter_is_victim' => '0',
            'contact_method' => 'platform',
            'consent' => '1',
        ])->assertRedirect(route('reports.confirmation'));

        $this->get(route('reports.confirmation'))
            ->assertOk()
            ->assertSee('Report submitted')
            ->assertSee('Case code')
            ->assertSee('Case secret');

        $this->assertSame(1, Report::query()->count());
    }

    public function test_ussd_starts_with_language_and_can_submit_report(): void
    {
        $language = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '',
        ]);

        $language->assertOk()->assertJsonFragment(['status' => 'active']);
        $this->assertStringContainsString('Choose a language', $language->json('response'));

        $abuse = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '4',
        ]);
        $abuse->assertOk();
        $this->assertStringContainsString('What happened?', $abuse->json('response'));

        $location = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '4*2',
        ]);
        $location->assertOk();
        $this->assertStringContainsString('Location', $location->json('response'));

        $description = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '4*2*0',
        ]);
        $description->assertOk();
        $this->assertStringContainsString('Describe what happened', $description->json('response'));

        $contact = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '4*2*0*0',
        ]);
        $contact->assertOk();
        $this->assertStringContainsString('How should we contact you?', $contact->json('response'));

        $submitted = $this->postJson('/api/ussd', [
            'sessionId' => 'ussd-test-1',
            'phoneNumber' => '+251911111111',
            'text' => '4*2*0*0*1',
        ]);

        $submitted->assertOk()->assertJsonPath('status', 'completed');
        $this->assertStringContainsString('Your report was submitted', $submitted->json('response'));
        $this->assertDatabaseHas('reports', [
            'channel' => 'ussd',
            'language' => 'en',
            'abuse_type' => 'online',
            'contact_method' => 'platform',
            'safe_time' => 'none',
        ]);

        $this->assertSame('completed', UssdSession::query()->where('session_id', 'ussd:ussd-test-1')->firstOrFail()->status);
    }

    public function test_telegram_language_callback_advances_to_harm_type(): void
    {
        $response = $this->postJson('/api/telegram/webhook', [
            'callback_query' => [
                'id' => 'callback-1',
                'data' => 'lang_am',
                'message' => ['chat' => ['id' => 123456]],
            ],
        ]);

        $response->assertOk()->assertJson(['ok' => true]);

        $session = UssdSession::query()->where('session_id', 'telegram:123456')->firstOrFail();
        $this->assertSame('am', $session->state['language']);
        $this->assertSame(2, $session->current_step);
    }

    public function test_telegram_start_sends_clickable_language_menu(): void
    {
        config(['services.telegram.bot_token' => 'test-token']);
        Http::fake();

        $this->postJson('/api/telegram/webhook', [
            'message' => [
                'text' => '/start',
                'chat' => ['id' => 123456],
            ],
        ])->assertOk()->assertJson(['ok' => true]);

        Http::assertSent(function ($request) {
            return str_ends_with($request->url(), '/sendMessage')
                && (string) $request['chat_id'] === '123456'
                && isset($request['reply_markup']['inline_keyboard']);
        });
    }

    public function test_json_report_api_returns_case_details(): void
    {
        $response = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => 'unknown',
            'region' => 'sidama',
            'zone' => 'hawassa',
            'woreda' => '05',
            'description' => 'Test API report',
            'reporter_is_victim' => true,
            'contact_method' => 'platform',
            'safe_time' => 'none',
            'consent' => true,
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['report_id', 'case_code', 'case_secret']);

        $this->assertSame(1, Report::query()->count());
    }

    public function test_api_requires_a_phone_number_for_call_or_sms_contact(): void
    {
        $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'reporter_is_victim' => true,
            'contact_method' => 'sms',
            'safe_time' => 'morning',
            'consent' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['contact_phone']);

        $this->assertSame(0, Report::query()->count());
    }

    public function test_api_stores_phone_contact_details_when_phone_alias_is_used(): void
    {
        $response = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'reporter_is_victim' => true,
            'contact_method' => 'phone',
            'contact_phone' => '+251 911 000 000',
            'safe_time' => 'morning',
            'consent' => true,
        ]);

        $response->assertCreated();
        $report = Report::query()->findOrFail($response->json('report_id'));
        $this->assertSame('call', $report->contact_method);
        $this->assertSame('+251 911 000 000', $report->contact_phone);
        $this->assertSame('morning', $report->safe_time);
    }

    public function test_api_allows_optional_safe_time_for_app_only_contact(): void
    {
        $response = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'reporter_is_victim' => true,
            'contact_method' => 'platform',
            'consent' => true,
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('reports', [
            'id' => $response->json('report_id'),
            'safe_time' => 'none',
        ]);
    }

    public function test_reporter_registration_requires_email_otp_verification(): void
    {
        config([
            'services.resend.key' => 'test-resend-key',
            'resend.from_email' => 'no-reply@example.com',
        ]);
        $code = null;
        Http::fake(function ($request) use (&$code) {
            preg_match('/[0-9]{6}/', $request->data()['text'] ?? '', $matches);
            $code = $matches[0] ?? null;

            return Http::response(['id' => 'email-id'], 200);
        });

        $this->postJson('/api/auth/register', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
        ])->assertOk()
            ->assertJsonMissingPath('token');

        $this->assertNotNull($code);
        $this->assertDatabaseMissing('users', ['email' => 'reporter@example.com']);
        $this->assertDatabaseHas('reporter_email_otps', [
            'email' => 'reporter@example.com',
            'purpose' => 'signup',
        ]);

        $response = $this->postJson('/api/auth/register/verify', [
            'name' => 'Test Reporter',
            'email' => 'reporter@example.com',
            'code' => $code,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['token', 'user']);

        $this->assertDatabaseHas('users', [
            'email' => 'reporter@example.com',
            'role' => 'reporter',
        ]);
        $this->assertNotNull(User::query()->where('email', 'reporter@example.com')->firstOrFail()->email_verified_at);
    }

    public function test_reporter_can_reset_password_with_email_otp(): void
    {
        config([
            'services.resend.key' => 'test-resend-key',
            'resend.from_email' => 'no-reply@example.com',
        ]);
        $reporter = User::factory()->create([
            'email' => 'reporter@example.com',
            'role' => 'reporter',
            'is_active' => true,
        ]);
        $reporter->createToken('existing-session');
        $code = null;
        Http::fake(function ($request) use (&$code) {
            preg_match('/[0-9]{6}/', $request->data()['text'] ?? '', $matches);
            $code = $matches[0] ?? null;

            return Http::response(['id' => 'email-id'], 200);
        });

        $this->postJson('/api/auth/forgot-password', [
            'email' => $reporter->email,
        ])->assertOk();

        $this->assertNotNull($code);
        $this->postJson('/api/auth/reset-password', [
            'email' => $reporter->email,
            'code' => $code,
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
        config([
            'services.resend.key' => 'test-resend-key',
            'resend.from_email' => 'no-reply@example.com',
        ]);
        Http::fake(function ($request) {
            return Http::response(['id' => 'email-id'], 200);
        });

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

    public function test_reporter_can_list_owned_reports(): void
    {
        $reporter = User::factory()->create([
            'role' => 'reporter',
            'is_active' => true,
        ]);

        Sanctum::actingAs($reporter);

        $report = Report::create([
            'reporter_id' => $reporter->id,
            'case_code' => 'SHK-OWNER-01',
            'case_code_hash' => hash('sha256', 'SHK-OWNER-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        $this->getJson('/api/my-reports')
            ->assertOk()
            ->assertJsonFragment(['case_code' => $report->case_code]);
    }

    public function test_authenticated_reporter_submission_is_owned(): void
    {
        $reporter = User::factory()->create([
            'role' => 'reporter',
            'is_active' => true,
        ]);

        Sanctum::actingAs($reporter);

        $response = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => 'unknown',
            'description' => 'Linked report',
            'reporter_is_victim' => true,
            'contact_method' => 'platform',
            'safe_time' => 'none',
            'consent' => true,
        ]);

        $response->assertCreated();

        $this->assertDatabaseHas('reports', [
            'id' => $response->json('report_id'),
            'reporter_id' => $reporter->id,
        ]);
    }

    public function test_reporter_can_view_and_update_owned_report(): void
    {
        $reporter = User::factory()->create([
            'role' => 'reporter',
            'is_active' => true,
        ]);

        $report = Report::create([
            'reporter_id' => $reporter->id,
            'case_code' => 'SHK-DASH-01',
            'case_code_hash' => hash('sha256', 'SHK-DASH-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'submitted',
            'contact_method' => 'platform',
            'safe_time' => 'none',
            'submitted_at' => now(),
        ]);

        Sanctum::actingAs($reporter);

        $this->getJson("/api/my-reports/{$report->id}")
            ->assertOk()
            ->assertJsonPath('case_code', 'SHK-DASH-01');

        $this->patchJson("/api/my-reports/{$report->id}/contact", [
            'contact_method' => 'sms',
            'contact_phone' => '+251911000000',
            'safe_time' => 'evening',
        ])->assertOk();

        $report->refresh();
        $this->assertSame('sms', $report->contact_method);
        $this->assertSame('+251911000000', $report->contact_phone);
        $this->assertSame('evening', $report->safe_time);
    }

    public function test_reporter_can_withdraw_consent(): void
    {
        $reporter = User::factory()->create(['role' => 'reporter', 'is_active' => true]);
        $organization = Organization::create(['name' => 'Safe Organization', 'type' => 'ngo', 'status' => 'approved']);
        $provider = Provider::create([
            'organization_id' => $organization->id,
            'name' => 'Safe Provider',
            'service_type' => 'counselling',
            'region' => 'Sidama',
            'languages' => ['en'],
        ]);
        $report = Report::create([
            'reporter_id' => $reporter->id,
            'case_code' => 'SHK-WITHDRAW-01',
            'case_code_hash' => hash('sha256', 'SHK-WITHDRAW-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'referred',
        ]);
        $consent = Consent::create([
            'report_id' => $report->id,
            'organization_id' => $organization->id,
            'provider_id' => $provider->id,
            'items_shown' => ['description'],
            'items_agreed' => ['description'],
            'agreed_at' => now(),
        ]);

        Sanctum::actingAs($reporter);

        $this->postJson("/api/my-reports/{$report->id}/consent/withdraw", [
            'consent_id' => $consent->id,
        ])->assertOk();

        $this->assertNotNull($consent->fresh()->withdrawn_at);
    }

    public function test_reporter_cannot_view_another_reporters_report(): void
    {
        $owner = User::factory()->create(['role' => 'reporter', 'is_active' => true]);
        $other = User::factory()->create(['role' => 'reporter', 'is_active' => true]);
        $report = Report::create([
            'reporter_id' => $owner->id,
            'case_code' => 'SHK-PRIVATE-01',
            'case_code_hash' => hash('sha256', 'SHK-PRIVATE-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'submitted',
        ]);

        Sanctum::actingAs($other);

        $this->getJson("/api/my-reports/{$report->id}")->assertForbidden();
    }

    public function test_provider_can_login_and_receive_a_bearer_token(): void
    {
        $user = User::factory()->create([
            'role' => 'provider_staff',
            'is_active' => true,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user']);
    }

    public function test_provider_api_requires_authentication(): void
    {
        $this->getJson('/api/provider/cases')
            ->assertUnauthorized();
    }

    public function test_evidence_can_be_uploaded_with_case_secret(): void
    {
        Storage::fake('evidence');

        $submission = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => 'unknown',
            'description' => 'Evidence test',
            'reporter_is_victim' => true,
            'contact_method' => 'platform',
            'safe_time' => 'none',
            'consent' => true,
        ])->assertCreated();

        $reportId = $submission->json('report_id');
        $secret = $submission->json('case_secret');

        $this->post("/api/reports/{$reportId}/evidence", [
            'case_secret' => $secret,
            'type' => 'photo',
            'file' => UploadedFile::fake()->image('evidence.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated()
            ->assertJsonStructure(['evidence_id']);

        $this->assertSame(1, EvidenceFile::count());
    }

    public function test_provider_cannot_access_report_without_consent(): void
    {
        $ownOrganization = Organization::create([
            'name' => 'Own Organization',
            'type' => 'ngo',
            'status' => 'approved',
        ]);
        $otherOrganization = Organization::create([
            'name' => 'Other Organization',
            'type' => 'ngo',
            'status' => 'approved',
        ]);

        $provider = Provider::create([
            'organization_id' => $otherOrganization->id,
            'name' => 'Other Provider',
            'service_type' => 'counselling',
            'region' => 'Sidama',
            'languages' => ['en'],
        ]);

        $report = Report::create([
            'case_code' => 'SHK-TEST-01',
            'case_code_hash' => hash('sha256', 'SHK-TEST-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'submitted',
        ]);

        $user = User::factory()->create([
            'organization_id' => $ownOrganization->id,
            'role' => 'provider_staff',
            'is_active' => true,
        ]);

        Sanctum::actingAs($user);

        $this->getJson("/api/provider/cases/{$report->id}")
            ->assertForbidden();

        $this->assertNull($provider->deleted_at ?? null);
    }

    public function test_contact_reveal_is_logged(): void
    {
        $organization = Organization::create([
            'name' => 'Audit Organization',
            'type' => 'ngo',
            'status' => 'approved',
        ]);
        $provider = Provider::create([
            'organization_id' => $organization->id,
            'name' => 'Audit Provider',
            'service_type' => 'counselling',
            'region' => 'Sidama',
            'languages' => ['en'],
        ]);
        $report = Report::create([
            'case_code' => 'SHK-AUDIT-01',
            'case_code_hash' => hash('sha256', 'SHK-AUDIT-01'),
            'case_secret_hash' => hash('sha256', 'secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'contact_phone' => '+251911000000',
            'status' => 'referred',
        ]);

        Consent::create([
            'report_id' => $report->id,
            'organization_id' => $organization->id,
            'provider_id' => $provider->id,
            'items_shown' => ['phone'],
            'items_agreed' => ['phone'],
            'agreed_at' => now(),
        ]);

        $user = User::factory()->create([
            'organization_id' => $organization->id,
            'role' => 'provider_staff',
            'is_active' => true,
        ]);

        Sanctum::actingAs($user);

        $this->postJson("/api/provider/cases/{$report->id}/reveal-contact")
            ->assertOk()
            ->assertJson(['phone' => '+251911000000']);

        $this->assertSame(1, CaseEvent::where('event_type', 'contact_revealed')->count());
    }

    public function test_report_can_be_submitted_with_consent(): void
    {
        $response = $this->post(route('reports.store'), [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => '25_39',
            'description' => 'Test report',
            'reporter_is_victim' => 1,
            'contact_method' => 'none',
            'safe_time' => 'none',
            'consent' => 1,
        ]);

        $response->assertRedirect(route('reports.confirmation'));

        $report = Report::query()->first();
        $this->assertNotNull($report);
        $this->assertNotNull($report->consent_given_at);
        $this->assertSame('submitted', $report->status);
    }
}

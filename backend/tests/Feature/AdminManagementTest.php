<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Consent;
use App\Models\Organization;
use App\Models\PlatformSetting;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.resend.key' => 'test-resend-key',
            'resend.from_email' => 'no-reply@example.com',
            'shukta.frontend_url' => 'https://shukta.example',
        ]);
    }

    public function test_admin_overview_and_referrals_do_not_expose_survivor_details(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $organization = $this->organization();
        $report = $this->report([
            'description' => 'Sensitive survivor story',
            'contact_phone' => '+251900000000',
            'reporter_name' => 'Private Name',
        ]);
        Consent::create([
            'report_id' => $report->id,
            'organization_id' => $organization->id,
            'items_shown' => ['description', 'phone'],
            'items_agreed' => ['description', 'phone'],
            'agreed_at' => now(),
        ]);
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/overview')
            ->assertOk()
            ->assertJsonPath('total_reports', 1)
            ->assertJsonPath('organizations.0.referred_cases', 1)
            ->assertJsonMissing(['description' => 'Sensitive survivor story'])
            ->assertJsonMissing(['contact_phone' => '+251900000000']);

        $this->getJson('/api/admin/referrals')
            ->assertOk()
            ->assertJsonPath('0.organization', $organization->name)
            ->assertJsonMissing(['case_code' => $report->case_code])
            ->assertJsonMissing(['description' => 'Sensitive survivor story']);
    }

    public function test_only_super_admin_can_invite_admins_or_read_security_logs(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin', 'is_active' => true]));

        $this->postJson('/api/admin/invitations', [
            'email' => 'new-admin@example.com',
            'role' => 'admin',
        ])->assertForbidden();

        $this->getJson('/api/admin/audit-logs')->assertForbidden();
        $this->putJson('/api/admin/settings', ['retention_days' => 90])->assertForbidden();
        $this->postJson('/api/admin/force-logout')->assertForbidden();
    }

    public function test_super_admin_can_update_encrypted_email_settings_and_global_translations(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'super_admin', 'is_active' => true]));

        $this->putJson('/api/admin/settings', [
            'mail_transport' => 'resend',
            'mail_from_email' => 'safety@example.com',
            'resend_api_key' => 'test-secret-resend-key',
            'translations' => [
                'EN' => ['brand' => 'Shukta'],
                'AM' => ['brand' => 'ሹክታ'],
            ],
        ])->assertOk()
            ->assertJsonPath('resend_configured', true)
            ->assertJsonPath('translations.EN.brand', 'Shukta')
            ->assertJsonMissingPath('resend_api_key');

        $storedValue = DB::table('platform_settings')->where('key', 'resend_api_key')->value('value');
        $this->assertNotSame('test-secret-resend-key', $storedValue);
        $this->getJson('/api/translations')
            ->assertOk()
            ->assertExactJson([
                'EN' => ['brand' => 'Shukta'],
                'AM' => ['brand' => 'ሹክታ'],
            ]);
    }

    public function test_invitation_is_sent_through_resend_without_returning_the_acceptance_token(): void
    {
        $sentEmail = null;
        Http::fake(function ($request) use (&$sentEmail) {
            $sentEmail = $request->data();

            return Http::response(['id' => 'email-id'], 200);
        });

        $superAdmin = User::factory()->create(['role' => 'super_admin', 'is_active' => true]);
        $organization = $this->organization();
        Sanctum::actingAs($superAdmin);

        $response = $this->postJson('/api/admin/invitations', [
            'email' => 'worker@example.com',
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
        ]);

        $response->assertCreated()
            ->assertJsonPath('message', 'Invitation email sent.')
            ->assertJsonMissingPath('accept_token');

        $this->assertSame(['worker@example.com'], $sentEmail['to']);
        $this->assertStringContainsString('https://shukta.example/accept-invitation?token=', $sentEmail['text']);
        $this->assertDatabaseHas('admin_invitations', [
            'email' => 'worker@example.com',
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
        ]);
        $this->assertSame(1, AuditLog::where('action', 'provider_staff_invited')->count());
    }

    public function test_invitation_is_not_saved_when_resend_rejects_the_email(): void
    {
        Http::fake(fn () => Http::response(['message' => 'invalid sender'], 422));
        Sanctum::actingAs(User::factory()->create(['role' => 'super_admin', 'is_active' => true]));
        $organization = $this->organization();

        $this->postJson('/api/admin/invitations', [
            'email' => 'worker@example.com',
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
        ])->assertServiceUnavailable();

        $this->assertDatabaseCount('admin_invitations', 0);
        $this->assertDatabaseCount('audit_logs', 0);
    }

    public function test_recipient_can_accept_the_email_invitation(): void
    {
        $sentEmail = null;
        Http::fake(function ($request) use (&$sentEmail) {
            $sentEmail = $request->data();

            return Http::response(['id' => 'email-id'], 200);
        });
        $organization = $this->organization();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin', 'is_active' => true]));

        $this->postJson('/api/admin/invitations', [
            'email' => 'worker@example.com',
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
        ])->assertCreated();

        preg_match('/token=([A-Za-z0-9]+)/', $sentEmail['text'], $matches);
        $this->assertNotEmpty($matches[1] ?? null);

        $this->postJson('/api/auth/accept-invitation', [
            'token' => $matches[1],
            'name' => 'Invited Worker',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
        ])->assertCreated()
            ->assertJsonPath('user.role', 'provider_staff')
            ->assertJsonPath('user.organization_id', $organization->id);

        $this->assertDatabaseMissing('admin_invitations', [
            'email' => 'worker@example.com',
            'accepted_at' => null,
        ]);
    }

    public function test_audit_logs_reject_updates_and_deletes(): void
    {
        $log = AuditLog::create([
            'actor_email' => 'admin@example.com',
            'action' => 'organization_approved',
            'subject_type' => 'organization',
            'subject_id' => '1',
        ]);

        try {
            AuditLog::query()->whereKey($log->id)->update(['action' => 'changed']);
            $this->fail('Audit log updates must be blocked by the database.');
        } catch (\Illuminate\Database\QueryException) {
            $this->assertDatabaseHas('audit_logs', [
                'id' => $log->id,
                'action' => 'organization_approved',
            ]);
        }

        try {
            $log->delete();
            $this->fail('Audit log deletes must be blocked by the database.');
        } catch (\Illuminate\Database\QueryException) {
            $this->assertDatabaseHas('audit_logs', ['id' => $log->id]);
        }
    }

    public function test_admin_can_reject_a_pending_organization(): void
    {
        $organization = Organization::create([
            'name' => 'Pending Organization',
            'type' => 'ngo',
            'status' => 'pending',
        ]);
        Sanctum::actingAs(User::factory()->create(['role' => 'admin', 'is_active' => true]));

        $this->patchJson("/api/admin/organizations/{$organization->id}/status", [
            'status' => 'rejected',
        ])->assertOk()->assertJsonPath('status', 'rejected');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'organization_rejected',
            'subject_id' => (string) $organization->id,
        ]);
    }

    public function test_suspending_an_organization_revokes_provider_case_access(): void
    {
        $organization = $this->organization();
        $provider = User::factory()->create([
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
            'is_active' => true,
        ]);
        Sanctum::actingAs(User::factory()->create(['role' => 'admin', 'is_active' => true]));

        $this->patchJson("/api/admin/organizations/{$organization->id}/status", [
            'status' => 'suspended',
        ])->assertOk();

        Sanctum::actingAs($provider);
        $this->getJson('/api/provider/cases')->assertForbidden();
    }

    public function test_contact_reveal_is_logged_for_super_admin_with_actor_and_case_code(): void
    {
        $organization = $this->organization();
        $provider = User::factory()->create([
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
            'is_active' => true,
            'email' => 'worker@example.com',
        ]);
        $report = $this->report(['contact_phone' => '+251900000000']);
        Consent::create([
            'report_id' => $report->id,
            'organization_id' => $organization->id,
            'items_shown' => ['phone'],
            'items_agreed' => ['phone'],
            'agreed_at' => now(),
        ]);

        Sanctum::actingAs($provider);
        $this->postJson("/api/provider/cases/{$report->id}/reveal-contact")
            ->assertOk()
            ->assertJsonPath('phone', '+251900000000');

        $this->assertDatabaseHas('audit_logs', [
            'actor_email' => 'worker@example.com',
            'action' => 'contact_revealed',
            'case_code' => $report->case_code,
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'super_admin', 'is_active' => true]));
        $this->getJson('/api/admin/audit-logs')
            ->assertOk()
            ->assertJsonFragment([
                'actor_email' => 'worker@example.com',
                'action' => 'contact_revealed',
                'case_code' => $report->case_code,
            ]);
    }

    public function test_closing_a_case_uses_the_configured_retention_period(): void
    {
        PlatformSetting::setValue('retention_days', '30');
        $organization = $this->organization();
        $provider = User::factory()->create([
            'role' => 'provider_staff',
            'organization_id' => $organization->id,
            'is_active' => true,
        ]);
        $report = $this->report();
        Consent::create([
            'report_id' => $report->id,
            'organization_id' => $organization->id,
            'items_shown' => [],
            'items_agreed' => [],
            'agreed_at' => now(),
        ]);

        Sanctum::actingAs($provider);
        $this->patchJson("/api/provider/cases/{$report->id}/status", ['status' => 'closed'])
            ->assertOk();

        $report->refresh();
        $this->assertSame('closed', $report->status);
        $this->assertEquals($report->closed_at->copy()->addDays(30), $report->retention_delete_at);
    }

    public function test_changing_retention_policy_updates_existing_closed_cases(): void
    {
        $report = $this->report([
            'status' => 'closed',
            'closed_at' => now()->subDays(10),
            'retention_delete_at' => now()->addDays(80),
        ]);
        Sanctum::actingAs(User::factory()->create(['role' => 'super_admin', 'is_active' => true]));

        $this->putJson('/api/admin/settings', ['retention_days' => 30])->assertOk();

        $report->refresh();
        $this->assertEquals($report->closed_at->copy()->addDays(30), $report->retention_delete_at);
    }

    public function test_expired_closed_report_and_evidence_are_permanently_deleted(): void
    {
        Storage::fake('evidence');
        $report = $this->report([
            'status' => 'closed',
            'closed_at' => now()->subDays(31),
            'retention_delete_at' => now()->subDay(),
        ]);
        $evidence = $report->evidenceFiles()->create([
            'type' => 'photo',
            'disk_path' => 'reports/'.$report->id.'/evidence.jpg',
            'original_filename' => 'evidence.jpg',
        ]);
        Storage::disk('evidence')->put($evidence->disk_path, 'private evidence');

        $this->artisan('reports:purge-expired')->assertSuccessful();

        $this->assertDatabaseMissing('reports', ['id' => $report->id]);
        $this->assertDatabaseMissing('evidence_files', ['id' => $evidence->id]);
        Storage::disk('evidence')->assertMissing($evidence->disk_path);
    }

    private function organization(): Organization
    {
        return Organization::create([
            'name' => 'Safe Organization',
            'type' => 'ngo',
            'region' => 'Sidama',
            'status' => 'approved',
        ]);
    }

    private function report(array $overrides = []): Report
    {
        return Report::create(array_merge([
            'case_code' => 'SHK-ADMIN-'.random_int(1000, 9999),
            'case_code_hash' => hash('sha256', 'case-code'),
            'case_secret_hash' => hash('sha256', 'case-secret'),
            'channel' => 'pwa',
            'abuse_type' => 'harassment',
            'status' => 'submitted',
            'submitted_at' => now(),
        ], $overrides));
    }
}

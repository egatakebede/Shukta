<?php

namespace App\Http\Controllers;

use App\Models\AdminInvitation;
use App\Models\AuditLog;
use App\Models\Consent;
use App\Models\Organization;
use App\Models\PlatformSetting;
use App\Models\Provider;
use App\Models\Report;
use App\Models\User;
use App\Services\PlatformEmailSender;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    public function __construct(private PlatformEmailSender $emailSender) {}

    public function overview(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $capacity = Provider::query()
            ->where('is_active', true)
            ->select('organization_id', 'capacity', DB::raw('COUNT(*) as total'))
            ->groupBy('organization_id', 'capacity')
            ->get()
            ->groupBy('organization_id');

        $referralCounts = Consent::query()
            ->whereNull('withdrawn_at')
            ->select('organization_id', DB::raw('COUNT(DISTINCT report_id) as total'))
            ->groupBy('organization_id')
            ->pluck('total', 'organization_id');

        $organizations = Organization::query()
            ->orderBy('name')
            ->get(['id', 'name', 'region', 'status'])
            ->map(function (Organization $organization) use ($capacity, $referralCounts) {
                $capacityCounts = ['available' => 0, 'limited' => 0, 'full' => 0];
                foreach ($capacity->get($organization->id, collect()) as $row) {
                    $capacityCounts[$row->capacity] = (int) $row->total;
                }

                return [
                    'id' => $organization->id,
                    'name' => $organization->name,
                    'region' => $organization->region,
                    'status' => $organization->status,
                    'capacity' => $capacityCounts,
                    'referred_cases' => (int) $referralCounts->get($organization->id, 0),
                ];
            });

        return response()->json([
            'total_reports' => Report::count(),
            'active_organizations' => Organization::where('status', 'approved')->count(),
            'pending_invites' => AdminInvitation::query()
                ->whereNull('accepted_at')
                ->whereNull('revoked_at')
                ->where('expires_at', '>', now())
                ->count(),
            'organizations' => $organizations,
        ]);
    }

    public function invite(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', 'in:admin,provider_staff'],
            'organization_id' => ['nullable', 'integer', 'required_if:role,provider_staff', 'exists:organizations,id'],
        ]);

        if ($validated['role'] === 'admin') {
            $this->authorizeSuperAdmin($request);
        }

        $email = Str::lower(trim($validated['email']));
        if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json(['message' => 'An account already exists for this email.'], 409);
        }

        $pendingInvitation = AdminInvitation::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->whereNull('accepted_at')
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->exists();
        if ($pendingInvitation) {
            return response()->json(['message' => 'An active invitation already exists for this email.'], 409);
        }

        $organization = null;
        if ($validated['role'] === 'provider_staff') {
            $organization = Organization::query()
                ->whereKey($validated['organization_id'])
                ->where('status', 'approved')
                ->first();

            if (! $organization) {
                return response()->json(['message' => 'Provider staff can only be invited to an approved organization.'], 422);
            }
        }

        $token = Str::random(64);
        $invitation = AdminInvitation::create([
            'email' => $email,
            'role' => $validated['role'],
            'organization_id' => $organization?->id,
            'token_hash' => hash('sha256', $token),
            'invited_by' => $request->user()->id,
            'expires_at' => now()->addDays(7),
        ]);

        if (! $this->emailSender->send(
            $email,
            'Your Shukta invitation',
            $this->invitationEmailText($token, $validated['role'], $organization?->name),
        )) {
            $invitation->delete();

            return response()->json(['message' => 'The invitation email could not be sent. Please check email configuration and try again.'], 503);
        }

        $this->recordAudit(
            $request,
            $validated['role'] === 'admin' ? 'admin_invited' : 'provider_staff_invited',
            'invitation',
            $invitation->id,
        );

        return response()->json([
            'id' => $invitation->id,
            'email' => $invitation->email,
            'role' => $invitation->role,
            'expires_at' => $invitation->expires_at,
            'message' => 'Invitation email sent.',
        ], 201);
    }

    public function staff(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $roles = $request->user()->role === 'super_admin'
            ? ['provider_staff', 'admin', 'super_admin']
            : ['provider_staff'];

        $users = User::query()
            ->with('organization:id,name')
            ->whereIn('role', $roles)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'organization_id', 'is_active', 'last_login_at']);

        return response()->json($users->map(fn (User $user) => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'organization_id' => $user->organization_id,
            'organization' => $user->organization?->name,
            'is_active' => $user->is_active,
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ]));
    }

    public function revokeUser(Request $request, User $user): JsonResponse
    {
        $this->authorizeAdmin($request);

        $actor = $request->user();
        abort_if($actor->is($user), 422, 'You cannot revoke your own account.');

        if ($actor->role !== 'super_admin') {
            abort_unless($user->role === 'provider_staff', 403);
        } else {
            abort_unless(in_array($user->role, ['provider_staff', 'admin'], true), 403);
        }

        $this->recordAudit($request, 'user_access_revoked', 'user', $user->id);
        $user->forceFill(['is_active' => false, 'deactivated_at' => now()])->save();
        $user->tokens()->delete();

        return response()->json(['message' => 'Account access revoked.']);
    }

    public function updateOrganizationStatus(Request $request, Organization $organization): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected,suspended'],
        ]);

        $status = $validated['status'];
        $organization->update([
            'status' => $status,
            'approved_by' => $status === 'approved' ? $request->user()->id : ($status === 'rejected' ? null : $organization->approved_by),
            'approved_at' => $status === 'approved' ? now() : ($status === 'rejected' ? null : $organization->approved_at),
        ]);

        $this->recordAudit(
            $request,
            match ($status) {
                'approved' => 'organization_approved',
                'rejected' => 'organization_rejected',
                default => 'organization_suspended',
            },
            'organization',
            $organization->id,
        );

        return response()->json(['id' => $organization->id, 'status' => $organization->status]);
    }

    public function referrals(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $consents = Consent::query()
            ->with(['organization:id,name', 'report:id,status'])
            ->whereNull('withdrawn_at')
            ->latest('created_at')
            ->limit(200)
            ->get(['id', 'report_id', 'organization_id', 'created_at']);

        return response()->json($consents->values()->map(fn (Consent $consent, int $index) => [
            'reference' => 'Referral '.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT),
            'organization' => $consent->organization?->name,
            'referred_at' => $consent->created_at?->toIso8601String(),
            'status' => $consent->report?->status,
        ]));
    }

    public function auditLogs(Request $request): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        return response()->json(AuditLog::query()
            ->latest()
            ->limit(200)
            ->get(['id', 'actor_email', 'action', 'subject_type', 'case_code', 'created_at'])
            ->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'actor_email' => $log->actor_email,
                'action' => $log->action,
                'subject_type' => $log->subject_type,
                'case_code' => $log->case_code,
                'created_at' => $log->created_at?->toIso8601String(),
            ]));
    }

    public function settings(Request $request): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        return response()->json($this->settingsPayload());
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        $validated = $request->validate([
            'retention_days' => ['sometimes', 'required', 'integer', 'min:1', 'max:3650'],
            'mail_transport' => ['sometimes', 'required', 'in:resend,smtp'],
            'mail_from_email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'resend_api_key' => ['sometimes', 'nullable', 'string', 'max:500'],
            'smtp_host' => ['sometimes', 'nullable', 'string', 'max:255'],
            'smtp_port' => ['sometimes', 'nullable', 'integer', 'between:1,65535'],
            'smtp_scheme' => ['sometimes', 'nullable', 'in:smtp,smtps'],
            'smtp_username' => ['sometimes', 'nullable', 'string', 'max:255'],
            'smtp_password' => ['sometimes', 'nullable', 'string', 'max:500'],
            'translations' => ['sometimes', 'array:EN,AM,OM'],
            'translations.EN' => ['sometimes', 'array'],
            'translations.EN.*' => ['string', 'max:3000'],
            'translations.AM' => ['sometimes', 'array'],
            'translations.AM.*' => ['string', 'max:3000'],
            'translations.OM' => ['sometimes', 'array'],
            'translations.OM.*' => ['string', 'max:3000'],
        ]);

        if (array_key_exists('retention_days', $validated)) {
            PlatformSetting::setValue('retention_days', (string) $validated['retention_days']);
            $this->refreshClosedCaseRetention((int) $validated['retention_days']);
            $this->recordAudit($request, 'retention_policy_updated', 'platform_setting', 'retention_days');
        }

        foreach ([
            'mail_transport',
            'mail_from_email',
            'resend_api_key',
            'smtp_host',
            'smtp_port',
            'smtp_scheme',
            'smtp_username',
            'smtp_password',
        ] as $key) {
            if (array_key_exists($key, $validated)) {
                if ($validated[$key] === null) {
                    PlatformSetting::removeValue($key);
                } else {
                    PlatformSetting::setValue($key, (string) $validated[$key]);
                }
            }
        }

        if (array_key_exists('translations', $validated)) {
            PlatformSetting::setValue(
                'translations',
                json_encode($validated['translations'], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            );
            $this->recordAudit($request, 'language_dictionary_updated', 'platform_setting', 'translations');
        }

        if (array_intersect(array_keys($validated), [
            'mail_transport',
            'mail_from_email',
            'resend_api_key',
            'smtp_host',
            'smtp_port',
            'smtp_scheme',
            'smtp_username',
            'smtp_password',
        ])) {
            $this->recordAudit($request, 'email_delivery_settings_updated', 'platform_setting', 'email');
        }

        return response()->json($this->settingsPayload());
    }

    public function translations(): JsonResponse
    {
        return response()->json($this->translationOverrides());
    }

    public function forceLogout(Request $request): JsonResponse
    {
        $this->authorizeSuperAdmin($request);

        $this->recordAudit($request, 'force_logout_all', 'platform', null);
        DB::table('personal_access_tokens')->delete();
        DB::table('sessions')->whereNotNull('user_id')->delete();

        return response()->json(['message' => 'All active sessions have been revoked.']);
    }

    private function invitationEmailText(string $token, string $role, ?string $organization): string
    {
        $acceptUrl = rtrim((string) config('shukta.frontend_url'), '/')
            .'/accept-invitation?token='.rawurlencode($token);
        $roleLabel = $role === 'admin' ? 'platform administrator' : 'NGO provider staff member';
        $organizationLine = $organization ? "Organization: {$organization}\n" : '';

        return "You have been invited to join Shukta as a {$roleLabel}.\n"
            .$organizationLine
            ."Accept your invitation within 7 days: {$acceptUrl}\n\n"
            .'If you were not expecting this invitation, you can ignore this email.';
    }

    private function settingsPayload(): array
    {
        $defaultTransport = config('services.resend.key')
            ? 'resend'
            : (config('mail.default') === 'smtp' ? 'smtp' : 'resend');
        $smtpHost = PlatformSetting::valueFor(
            'smtp_host',
            config('mail.default') === 'smtp' ? config('mail.mailers.smtp.host') : null,
        );
        $smtpUsername = PlatformSetting::valueFor(
            'smtp_username',
            config('mail.default') === 'smtp' ? config('mail.mailers.smtp.username') : null,
        );
        $resendApiKey = PlatformSetting::valueFor('resend_api_key', config('services.resend.key'));

        return [
            'retention_days' => (int) PlatformSetting::valueFor('retention_days', config('shukta.retention_days', 90)),
            'mail_transport' => PlatformSetting::valueFor('mail_transport', $defaultTransport),
            'mail_from_email' => PlatformSetting::valueFor('mail_from_email', config('resend.from_email')),
            'resend_configured' => (bool) $resendApiKey,
            'smtp_configured' => (bool) $smtpHost,
            'smtp_host' => $smtpHost,
            'smtp_port' => (int) PlatformSetting::valueFor(
                'smtp_port',
                config('mail.default') === 'smtp' ? config('mail.mailers.smtp.port') : 587,
            ),
            'smtp_scheme' => PlatformSetting::valueFor(
                'smtp_scheme',
                config('mail.default') === 'smtp' ? config('mail.mailers.smtp.scheme') : null,
            ),
            'smtp_username_configured' => (bool) $smtpUsername,
            'translations' => $this->translationOverrides(),
        ];
    }

    private function translationOverrides(): array
    {
        $dictionary = PlatformSetting::valueFor('translations', '{}');

        return json_decode((string) $dictionary, true, 512, JSON_THROW_ON_ERROR);
    }

    private function refreshClosedCaseRetention(int $retentionDays): void
    {
        Report::query()
            ->where('status', 'closed')
            ->whereNotNull('closed_at')
            ->orderBy('id')
            ->chunkById(100, function ($reports) use ($retentionDays): void {
                foreach ($reports as $report) {
                    $report->update([
                        'retention_delete_at' => $report->closed_at->copy()->addDays($retentionDays),
                    ]);
                }
            });
    }

    private function recordAudit(
        Request $request,
        string $action,
        string $subjectType,
        int|string|null $subjectId,
        ?string $caseCode = null,
    ): void {
        $user = $request->user();

        AuditLog::create([
            'actor_id' => $user?->id,
            'actor_email' => $user?->email,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId === null ? null : (string) $subjectId,
            'case_code' => $caseCode,
            'ip_hash' => $request->ip()
                ? hash_hmac('sha256', $request->ip(), (string) config('app.key'))
                : null,
        ]);
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(in_array($request->user()->role, ['super_admin', 'admin'], true), 403);
    }

    private function authorizeSuperAdmin(Request $request): void
    {
        abort_unless($request->user()->role === 'super_admin', 403);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\AdminInvitation;
use App\Models\User;
use App\Services\PlatformEmailSender;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));
        if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json(['message' => 'An account already exists for this email.'], 422);
        }

        $sendResponse = $this->sendReporterOtp($email, 'signup');
        if ($sendResponse === null) {
            return response()->json(['message' => 'If this address can receive email, a verification code has been sent.']);
        }
        if ($sendResponse instanceof JsonResponse) {
            return $sendResponse;
        }

        DB::table('reporter_email_otps')->updateOrInsert(
            ['email' => $email, 'purpose' => 'signup'],
            [
                'code_hash' => $this->hashOtp($sendResponse),
                'expires_at' => now()->addMinutes(10),
                'attempts' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        return response()->json(['message' => 'If this address can receive email, a verification code has been sent.']);
    }

    public function verifyRegistration(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($validated['email']));
        $result = DB::transaction(function () use ($validated, $email) {
            $otp = DB::table('reporter_email_otps')
                ->where('email', $email)
                ->where('purpose', 'signup')
                ->lockForUpdate()
                ->first();

            if (! $this->otpCanBeUsed($otp, $validated['code'])) {
                return null;
            }

            if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
                return false;
            }

            $user = User::create([
                'name' => $validated['name'],
                'email' => $email,
                'password' => $validated['password'],
                'role' => 'reporter',
                'is_active' => true,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            DB::table('reporter_email_otps')->where('id', $otp->id)->delete();

            return $user;
        });

        if ($result === null) {
            return response()->json(['message' => 'The verification code is invalid or expired.'], 422);
        }
        if ($result === false) {
            return response()->json(['message' => 'An account already exists for this email.'], 409);
        }

        $token = $result->createToken('shukta-reporter')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $result->id,
                'name' => $result->name,
                'email' => $result->email,
                'role' => $result->role,
                'organization_id' => null,
            ],
        ], 201);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->where('role', 'reporter')
            ->where('is_active', true)
            ->first();

        if ($user) {
            $sendResponse = $this->sendReporterOtp($email, 'password_reset');
            if ($sendResponse === null) {
                return response()->json(['message' => 'If an active reporter account exists for this address, a password reset code has been sent.']);
            }
            if ($sendResponse instanceof JsonResponse) {
                return $sendResponse;
            }

            DB::table('reporter_email_otps')->updateOrInsert(
                ['email' => $email, 'purpose' => 'password_reset'],
                [
                    'code_hash' => $this->hashOtp($sendResponse),
                    'expires_at' => now()->addMinutes(10),
                    'attempts' => 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }

        return response()->json(['message' => 'If an active reporter account exists for this address, a password reset code has been sent.']);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($validated['email']));
        $updated = DB::transaction(function () use ($validated, $email) {
            $otp = DB::table('reporter_email_otps')
                ->where('email', $email)
                ->where('purpose', 'password_reset')
                ->lockForUpdate()
                ->first();

            if (! $this->otpCanBeUsed($otp, $validated['code'])) {
                return false;
            }

            $user = User::query()
                ->whereRaw('LOWER(email) = ?', [$email])
                ->where('role', 'reporter')
                ->where('is_active', true)
                ->first();

            if (! $user) {
                return false;
            }

            $user->update(['password' => $validated['password']]);
            $user->tokens()->delete();
            DB::table('reporter_email_otps')->where('id', $otp->id)->delete();

            return true;
        });

        if (! $updated) {
            return response()->json(['message' => 'The reset code is invalid or expired.'], 422);
        }

        return response()->json(['message' => 'Password updated. You can now sign in.']);
    }

    private function sendReporterOtp(string $email, string $purpose): string|JsonResponse|null
    {
        $recentOtp = DB::table('reporter_email_otps')
            ->where('email', $email)
            ->where('purpose', $purpose)
            ->where('created_at', '>', now()->subSeconds(60))
            ->exists();
        if ($recentOtp) {
            return null;
        }

        $code = (string) random_int(100000, 999999);
        $subject = $purpose === 'signup' ? 'Your Shukta verification code' : 'Your Shukta password reset code';
        $purposeText = $purpose === 'signup' ? 'verify your email address' : 'reset your password';
        $sent = app(PlatformEmailSender::class)->send(
            $email,
            $subject,
            "Use this code to {$purposeText}: {$code}\n\nThis code expires in 10 minutes. If you did not request it, you can ignore this email.",
        );
        if (! $sent) {
            return response()->json(['message' => 'Could not send the email right now. Please try again later.'], 503);
        }

        return $code;
    }

    private function hashOtp(string $code): string
    {
        return hash_hmac('sha256', $code, (string) config('app.key'));
    }

    private function otpCanBeUsed(?object $otp, string $code): bool
    {
        if (! $otp || $otp->attempts >= 5 || now()->greaterThanOrEqualTo($otp->expires_at)) {
            return false;
        }

        if (! hash_equals($otp->code_hash, $this->hashOtp($code))) {
            DB::table('reporter_email_otps')->where('id', $otp->id)->increment('attempts');

            return false;
        }

        return true;
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! $user->is_active || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials or inactive account.'], 401);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $token = $user->createToken('shukta-web')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'organization_id' => $user->organization_id,
            ],
        ]);
    }

    public function myReports(Request $request): JsonResponse
    {
        $reports = $request->user()->reports()
            ->latest('submitted_at')
            ->get()
            ->map(fn($report) => [
                'id' => $report->id,
                'case_code' => $report->case_code,
                'type' => $report->abuse_type,
                'region' => $report->region,
                'status' => $report->status,
                'date' => $report->submitted_at?->format('M j, Y'),
            ]);

        return response()->json($reports);
    }

    public function reportDetail(Request $request, \App\Models\Report $report): JsonResponse
    {
        abort_unless($report->reporter_id === $request->user()->id, 403);

        return response()->json([
            'id' => $report->id,
            'case_code' => $report->case_code,
            'type' => $report->abuse_type,
            'language' => $report->language,
            'region' => $report->region,
            'zone' => $report->zone,
            'woreda' => $report->woreda,
            'description' => $report->description,
            'contact_method' => $report->contact_method,
            'contact_phone' => $report->contact_phone,
            'safe_time' => $report->safe_time,
            'status' => $report->status,
            'date' => $report->submitted_at?->format('M j, Y'),
            'evidence' => $report->evidenceFiles()
                ->latest()
                ->get(['id', 'type', 'original_filename', 'mime_type', 'size_bytes', 'captured_at'])
                ->map(fn ($file) => [
                    'id' => $file->id,
                    'type' => $file->type,
                    'filename' => $file->original_filename,
                    'mime_type' => $file->mime_type,
                    'size_bytes' => $file->size_bytes,
                    'captured_at' => $file->captured_at?->toIso8601String(),
                ]),
            'consents' => $report->consents()
                ->with('organization:id,name')
                ->latest('agreed_at')
                ->get(['id', 'organization_id', 'items_agreed', 'agreed_at', 'withdrawn_at'])
                ->map(fn ($consent) => [
                    'id' => $consent->id,
                    'organization' => $consent->organization?->name,
                    'items_agreed' => $consent->items_agreed ?? [],
                    'agreed_at' => $consent->agreed_at?->toIso8601String(),
                    'withdrawn_at' => $consent->withdrawn_at?->toIso8601String(),
                ]),
        ]);
    }

    public function updateReportContact(Request $request, \App\Models\Report $report): JsonResponse
    {
        abort_unless($report->reporter_id === $request->user()->id, 403);

        $validated = $request->validate([
            'contact_method' => ['required', 'in:call,sms,platform,none'],
            'contact_phone' => ['nullable', 'string', 'max:30', 'required_if:contact_method,call,sms'],
            'safe_time' => ['nullable', 'string', 'in:morning,afternoon,evening,any,none', 'required_if:contact_method,call,sms'],
        ]);

        $report->update([
            'contact_method' => $validated['contact_method'],
            'contact_phone' => $validated['contact_phone'] ?? null,
            'safe_time' => $validated['safe_time'] ?? 'none',
        ]);

        return response()->json(['message' => 'Contact preferences updated.']);
    }

    public function withdrawConsent(Request $request, \App\Models\Report $report): JsonResponse
    {
        abort_unless($report->reporter_id === $request->user()->id, 403);

        $validated = $request->validate([
            'consent_id' => ['required', 'integer'],
        ]);

        $consent = $report->consents()->whereKey($validated['consent_id'])->firstOrFail();
        $consent->update(['withdrawn_at' => now()]);

        return response()->json(['message' => 'Organization access revoked.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'organization_id' => $user->organization_id,
        ]);
    }

    public function acceptInvitation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $invitation = AdminInvitation::query()
            ->where('token_hash', hash('sha256', $validated['token']))
            ->whereNull('accepted_at')
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->firstOrFail();

        if (User::where('email', $invitation->email)->exists()) {
            return response()->json(['message' => 'An account already exists for this invitation.'], 409);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $invitation->email,
            'password' => $validated['password'],
            'role' => $invitation->role,
            'organization_id' => $invitation->organization_id,
            'is_active' => true,
            'invited_by' => $invitation->invited_by,
        ]);

        $invitation->update(['accepted_at' => now()]);
        $token = $user->createToken('shukta-web')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $user], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }
}

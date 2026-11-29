<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ReporterOtpController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));
        if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return $this->genericSignupResponse();
        }

        $code = $this->sendOtp($email, 'signup');
        if ($code instanceof JsonResponse) {
            return $code;
        }
        if ($code !== null) {
            $this->storeOtp($email, 'signup', $code);
        }

        return $this->genericSignupResponse();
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
        $user = DB::transaction(function () use ($validated, $email) {
            $otp = $this->lockOtp($email, 'signup');
            if (! $this->validOtp($otp, $validated['code'])) {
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

        if ($user === null) {
            return response()->json(['message' => 'The verification code is invalid or expired.'], 422);
        }
        if ($user === false) {
            return response()->json(['message' => 'An account already exists for this email.'], 409);
        }

        return response()->json([
            'token' => $user->createToken('shukta-reporter')->plainTextToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'organization_id' => null,
            ],
        ], 201);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = strtolower(trim($validated['email']));
        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->where('role', 'reporter')
            ->where('is_active', true)
            ->exists();

        if ($user) {
            $code = $this->sendOtp($email, 'password_reset');
            if ($code instanceof JsonResponse) {
                return $code;
            }
            if ($code !== null) {
                $this->storeOtp($email, 'password_reset', $code);
            }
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
            $otp = $this->lockOtp($email, 'password_reset');
            if (! $this->validOtp($otp, $validated['code'])) {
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

    private function sendOtp(string $email, string $purpose): string|JsonResponse|null
    {
        $recentOtp = DB::table('reporter_email_otps')
            ->where('email', $email)
            ->where('purpose', $purpose)
            ->where('created_at', '>', now()->subSeconds(60))
            ->exists();
        if ($recentOtp) {
            return null;
        }

        $apiKey = config('services.resend.key');
        $fromEmail = config('resend.from_email');
        if (! $apiKey || ! $fromEmail) {
            Log::error('Reporter OTP email is not configured in Resend.');

            return response()->json(['message' => 'Email verification is temporarily unavailable. Please try again later.'], 503);
        }

        $code = (string) random_int(100000, 999999);
        $subject = $purpose === 'signup' ? 'Your Shukta verification code' : 'Your Shukta password reset code';
        $action = $purpose === 'signup' ? 'verify your email address' : 'reset your password';

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout(10)
                ->post('https://api.resend.com/emails', [
                    'from' => $fromEmail,
                    'to' => [$email],
                    'subject' => $subject,
                    'text' => "Use this code to {$action}: {$code}\n\nThis code expires in 10 minutes. If you did not request it, you can ignore this email.",
                ]);
        } catch (ConnectionException $exception) {
            Log::error('Could not connect to Resend while sending a reporter OTP.', ['exception' => $exception->getMessage()]);

            return response()->json(['message' => 'Could not send the email right now. Please try again later.'], 503);
        }

        if (! $response->successful()) {
            Log::error('Resend rejected a reporter OTP email.', ['status' => $response->status()]);

            return response()->json(['message' => 'Could not send the email right now. Please try again later.'], 503);
        }

        return $code;
    }

    private function storeOtp(string $email, string $purpose, string $code): void
    {
        DB::table('reporter_email_otps')->updateOrInsert(
            ['email' => $email, 'purpose' => $purpose],
            [
                'code_hash' => hash_hmac('sha256', $code, (string) config('app.key')),
                'expires_at' => now()->addMinutes(10),
                'attempts' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );
    }

    private function lockOtp(string $email, string $purpose): ?object
    {
        return DB::table('reporter_email_otps')
            ->where('email', $email)
            ->where('purpose', $purpose)
            ->lockForUpdate()
            ->first();
    }

    private function validOtp(?object $otp, string $code): bool
    {
        if (! $otp || $otp->attempts >= 5 || now()->greaterThanOrEqualTo($otp->expires_at)) {
            return false;
        }

        if (! hash_equals($otp->code_hash, hash_hmac('sha256', $code, (string) config('app.key')))) {
            DB::table('reporter_email_otps')->where('id', $otp->id)->increment('attempts');

            return false;
        }

        return true;
    }

    private function genericSignupResponse(): JsonResponse
    {
        return response()->json(['message' => 'If this address can receive email, a verification code has been sent.']);
    }
}

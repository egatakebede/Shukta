<?php

namespace App\Http\Controllers;

use App\Models\AdminInvitation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'reporter',
            'is_active' => true,
        ]);

        $token = $user->createToken('shukta-reporter')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'organization_id' => null,
            ],
        ], 201);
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

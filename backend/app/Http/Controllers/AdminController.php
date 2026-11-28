<?php

namespace App\Http\Controllers;

use App\Models\AdminInvitation;
use App\Models\Organization;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        return response()->json([
            'total_reports' => Report::count(),
            'active_organizations' => Organization::where('status', 'approved')->count(),
            'pending_invites' => AdminInvitation::whereNull('accepted_at')->whereNull('revoked_at')->count(),
            'organizations' => Organization::orderBy('name')->get([
                'id',
                'name',
                'region',
                'status',
            ]),
        ]);
    }

    public function invite(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', 'in:admin,provider_staff'],
            'organization_id' => ['nullable', 'integer', 'exists:organizations,id'],
        ]);

        $token = Str::random(64);

        $invitation = AdminInvitation::create([
            'email' => $validated['email'],
            'role' => $validated['role'],
            'organization_id' => $validated['organization_id'] ?? null,
            'token_hash' => hash('sha256', $token),
            'invited_by' => $request->user()->id,
            'expires_at' => now()->addDays(7),
        ]);

        return response()->json([
            'id' => $invitation->id,
            'email' => $invitation->email,
            'expires_at' => $invitation->expires_at,
            'accept_token' => $token,
        ], 201);
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(in_array($request->user()->role, ['super_admin', 'admin'], true), 403);
    }
}

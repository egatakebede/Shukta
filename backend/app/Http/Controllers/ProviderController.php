<?php

namespace App\Http\Controllers;

use App\Models\CaseEvent;
use App\Models\Consent;
use App\Models\AuditLog;
use App\Models\Organization;
use App\Models\PlatformSetting;
use App\Models\Provider;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProviderController extends Controller
{
    public function index(): JsonResponse
    {
        $providers = Provider::query()
            ->with('organization:id,name,type,region,status')
            ->where('is_active', true)
            ->whereHas('organization', fn($query) => $query->where('status', 'approved'))
            ->orderBy('name')
            ->get()
            ->map(fn(Provider $provider) => [
                'id' => $provider->id,
                'name' => $provider->name,
                'service_type' => $provider->service_type,
                'region' => $provider->region,
                'capacity' => $provider->capacity,
                'organization' => $provider->organization ? [
                    'id' => $provider->organization->id,
                    'name' => $provider->organization->name,
                    'type' => $provider->organization->type,
                    'region' => $provider->organization->region,
                ] : null,
            ]);

        return response()->json($providers);
    }

    public function inbox(Request $request): JsonResponse
    {
        $this->authorizeProvider($request);
        $user = $request->user();
        abort_unless($user->organization_id, 403, 'No organization is assigned.');

        $consents = Consent::query()
            ->with('report:id,case_code,abuse_type,region,zone,woreda,status,description,contact_phone,reporter_name,reporter_is_victim,safe_time,submitted_at')
            ->where('organization_id', $user->organization_id)
            ->whereNull('withdrawn_at')
            ->latest('agreed_at')
            ->get();

        $cases = $consents->map(function (Consent $consent) {
            $report = $consent->report;

            return $report ? [
                'id' => $report->id,
                'code' => $report->case_code,
                'type' => $report->abuse_type,
                'region' => trim(implode(' • ', array_filter([$report->region, $report->zone, $report->woreda]))),
                'date' => $report->submitted_at?->format('M j, Y'),
                'status' => $report->status,
            ] : null;
        })->filter()->values();

        return response()->json($cases);
    }

    public function caseDetail(Request $request, Report $report): JsonResponse
    {
        $this->authorizeReportAccess($request, $report);

        $consent = Consent::query()
            ->where('report_id', $report->id)
            ->where('organization_id', $request->user()->organization_id)
            ->whereNull('withdrawn_at')
            ->latest('agreed_at')
            ->firstOrFail();

        $agreed = $consent->items_agreed ?? [];

        return response()->json([
            'id' => $report->id,
            'code' => $report->case_code,
            'type' => $report->abuse_type,
            'region' => $report->region,
            'zone' => $report->zone,
            'woreda' => $report->woreda,
            'status' => $report->status,
            'date' => $report->submitted_at?->format('M j, Y'),
            'description' => in_array('description', $agreed, true) ? $report->description : null,
            'phone' => in_array('phone', $agreed, true) ? $report->contact_phone : null,
            'reporter_name' => in_array('name', $agreed, true) ? $report->reporter_name : null,
            'safe_time' => $report->safe_time,
            'evidence' => $report->evidenceFiles()
                ->get(['id', 'type', 'original_filename', 'mime_type', 'size_bytes'])
                ->map(fn($file) => [
                    'id' => $file->id,
                    'type' => $file->type,
                    'filename' => $file->original_filename,
                    'mime_type' => $file->mime_type,
                    'size_bytes' => $file->size_bytes,
                ]),
        ]);
    }

    public function updateStatus(Request $request, Report $report): JsonResponse
    {
        $this->authorizeReportAccess($request, $report);

        $validated = $request->validate([
            'status' => ['required', 'in:submitted,referred,in_contact,closed'],
        ]);

        $closedAt = $validated['status'] === 'closed'
            ? ($report->closed_at ?? now())
            : null;
        $retentionDeleteAt = $validated['status'] === 'closed'
            ? ($report->retention_delete_at ?? $closedAt->copy()->addDays(
                (int) PlatformSetting::valueFor('retention_days', config('shukta.retention_days', 90))
            ))
            : null;

        $report->update([
            'status' => $validated['status'],
            'closed_at' => $closedAt,
            'retention_delete_at' => $retentionDeleteAt,
        ]);

        CaseEvent::create([
            'report_id' => $report->id,
            'actor_type' => 'provider',
            'actor_id' => $request->user()->id,
            'event_type' => 'status_updated',
            'payload' => ['status' => $validated['status']],
        ]);

        return response()->json(['status' => $report->status]);
    }

    public function revealContact(Request $request, Report $report): JsonResponse
    {
        $this->authorizeReportAccess($request, $report);

        $consent = Consent::query()
            ->where('report_id', $report->id)
            ->where('organization_id', $request->user()->organization_id)
            ->whereNull('withdrawn_at')
            ->whereJsonContains('items_agreed', 'phone')
            ->firstOrFail();

        CaseEvent::create([
            'report_id' => $report->id,
            'actor_type' => 'provider',
            'actor_id' => $request->user()->id,
            'event_type' => 'contact_revealed',
            'payload' => ['consent_id' => $consent->id],
        ]);

        AuditLog::create([
            'actor_id' => $request->user()->id,
            'actor_email' => $request->user()->email,
            'action' => 'contact_revealed',
            'subject_type' => 'report',
            'subject_id' => (string) $report->id,
            'case_code' => $report->case_code,
            'ip_hash' => $request->ip()
                ? hash_hmac('sha256', $request->ip(), (string) config('app.key'))
                : null,
        ]);

        return response()->json(['phone' => $report->contact_phone]);
    }

    private function authorizeReportAccess(Request $request, Report $report): void
    {
        $this->authorizeProvider($request);

        abort_unless($request->user()->organization_id, 403);

        abort_unless(Consent::where('report_id', $report->id)
            ->where('organization_id', $request->user()->organization_id)
            ->whereNull('withdrawn_at')
            ->exists(), 403);
    }

    private function authorizeProvider(Request $request): void
    {
        $user = $request->user();
        abort_unless($user->role === 'provider_staff' && $user->is_active && $user->organization_id, 403);
        abort_unless(
            Organization::query()
                ->whereKey($user->organization_id)
                ->where('status', 'approved')
                ->exists(),
            403,
            'Your organization is not currently approved.'
        );
    }
}

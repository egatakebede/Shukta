<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReportRequest;
use App\Models\Consent;
use App\Models\Provider;
use App\Models\Report;
use App\Services\Reports\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports) {}

    public function create(): View
    {
        return view('reports.create');
    }

    public function store(StoreReportRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $out = $this->reports->create('pwa', [
            'language' => $data['language'],
            'abuse_type' => $data['abuse_type'],
            'age_band' => $data['age_band'] ?? 'unknown',
            'region' => $data['region'] ?? null,
            'zone' => $data['zone'] ?? null,
            'woreda' => $data['woreda'] ?? null,
            'description' => $data['description'] ?? null,
            'reporter_name' => $data['reporter_name'] ?? null,
            'reporter_is_victim' => (bool) $data['reporter_is_victim'],
            'contact_method' => $data['contact_method'],
            'contact_phone' => $data['contact_phone'] ?? null,
            'safe_time' => $data['safe_time'] ?? 'none',
            'consent_given_at' => now(),
        ]);

        return redirect()
            ->route('reports.confirmation')
            ->with([
                'case_code' => $out['case_code'],
                'case_secret' => $out['case_secret'],
            ]);
    }

    public function storeApi(StoreReportRequest $request): JsonResponse
    {
        $data = $request->validated();

        $contactMethod = match ($data['contact_method']) {
            'app' => 'platform',
            'phone' => 'call',
            default => $data['contact_method'],
        };

        $safeTimeInput = $data['safe_time'] ?? 'none';
        $safeTime = match ($safeTimeInput) {
            'Morning (9:00 AM - 12:00 PM)', 'Morning (9:00 AM – 12:00 PM)' => 'morning',
            'Afternoon (2:00 PM - 5:00 PM)', 'Afternoon (2:00 PM – 5:00 PM)' => 'afternoon',
            'Anytime' => 'any',
            'morning', 'afternoon', 'evening', 'any', 'none' => $safeTimeInput,
            default => 'none',
        };

        $reporter = Auth::guard('sanctum')->user();

        $out = $this->reports->create('pwa', [
            'language' => $data['language'] ?? 'en',
            'abuse_type' => $data['abuse_type'],
            'age_band' => $data['age_band'] ?? 'unknown',
            'region' => $data['region'] ?? null,
            'zone' => $data['zone'] ?? null,
            'woreda' => $data['woreda'] ?? null,
            'description' => $data['description'] ?? null,
            'reporter_name' => $data['reporter_name'] ?? null,
            'reporter_is_victim' => (bool) ($data['reporter_is_victim'] ?? true),
            'contact_method' => $contactMethod,
            'contact_phone' => $data['contact_phone'] ?? null,
            'safe_time' => $safeTime,
            'consent_given_at' => now(),
            'reporter_id' => $reporter?->role === 'reporter' ? $reporter->id : null,
        ]);

        return response()->json([
            'report_id' => $out['report']->id,
            'case_code' => $out['case_code'],
            'case_secret' => $out['case_secret'],
        ], 201);
    }

    public function consentApi(Request $request, Report $report): JsonResponse
    {
        $validated = $request->validate([
            'provider_id' => ['required', 'integer', 'exists:providers,id'],
            'items_agreed' => ['required', 'array'],
            'items_shown' => ['sometimes', 'array'],
        ]);

        $provider = Provider::query()->findOrFail($validated['provider_id']);

        $consent = Consent::create([
            'report_id' => $report->id,
            'organization_id' => $provider->organization_id,
            'provider_id' => $provider->id,
            'items_shown' => $validated['items_shown'] ?? $validated['items_agreed'],
            'items_agreed' => $validated['items_agreed'],
            'agreed_at' => now(),
        ]);

        return response()->json(['consent_id' => $consent->id], 201);
    }

    public function confirmation(): View|RedirectResponse
    {
        if (! session('case_code')) {
            return redirect()->route('reports.create');
        }

        return view('reports.confirmation', [
            'caseCode' => session('case_code'),
            'caseSecret' => session('case_secret'),
        ]);
    }
}

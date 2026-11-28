<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreReportRequest;
use App\Services\Reports\ReportService;
use Illuminate\Http\RedirectResponse;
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
            'language'           => $data['language'],
            'abuse_type'         => $data['abuse_type'],
            'age_band'           => $data['age_band'] ?? 'unknown',
            'region'             => $data['region'] ?? null,
            'zone'               => $data['zone'] ?? null,
            'woreda'             => $data['woreda'] ?? null,
            'description'        => $data['description'] ?? null,
            'reporter_name'      => $data['reporter_name'] ?? null,
            'reporter_is_victim' => (bool) $data['reporter_is_victim'],
            'contact_method'     => $data['contact_method'],
            'contact_phone'      => $data['contact_phone'] ?? null,
            'safe_time'          => $data['safe_time'],
        ]);

        return redirect()
            ->route('reports.confirmation')
            ->with([
                'case_code'   => $out['case_code'],
                'case_secret' => $out['case_secret'],
            ]);
    }

    public function confirmation(): View|RedirectResponse
    {
        if (! session('case_code')) {
            return redirect()->route('reports.create');
        }

        return view('reports.confirmation', [
            'caseCode'   => session('case_code'),
            'caseSecret' => session('case_secret'),
        ]);
    }
}

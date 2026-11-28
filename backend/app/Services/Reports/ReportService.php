<?php

namespace App\Services\Reports;

use App\Models\Report;
use App\Services\Cases\CaseCodeService;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ReportService
{
    public function __construct(private CaseCodeService $caseCodes) {}

    public function create(string $channel, array $draft): array
    {
        [$caseCode, $caseSecret] = $this->caseCodes->generate();

        return DB::transaction(function () use ($channel, $draft, $caseCode, $caseSecret) {
            $report = Report::create([
                'case_code'          => $caseCode,
                'case_code_hash'     => $this->caseCodes->hash($caseCode),
                'case_secret_hash'   => $this->caseCodes->hash($caseSecret),

                'channel'            => $channel,
                'abuse_type'         => Arr::get($draft, 'abuse_type'),
                'age_band'           => Arr::get($draft, 'age_band', 'unknown'),
                'region'             => Arr::get($draft, 'region'),
                'zone'               => Arr::get($draft, 'zone'),
                'woreda'             => Arr::get($draft, 'woreda'),
                'language'           => Arr::get($draft, 'language', 'am'),

                'description'        => Arr::get($draft, 'description'),
                'reporter_name'      => Arr::get($draft, 'reporter_name'),
                'reporter_is_victim' => Arr::get($draft, 'reporter_is_victim', true),

                'contact_method'     => Arr::get($draft, 'contact_method', 'none'),
                'contact_phone'      => Arr::get($draft, 'contact_phone'),
                'safe_time'          => Arr::get($draft, 'safe_time', 'none'),

                'phone_hash'         => Arr::get($draft, 'phone_hash'),
                'telegram_id_hash'   => Arr::get($draft, 'telegram_id_hash'),

                'status'             => 'submitted',
                'submitted_at'       => now(),
                'retention_delete_at'=> now()->addDays(config('shukta.retention_days', 90)),
            ]);

            return [
                'report'      => $report,
                'case_code'   => $caseCode,
                'case_secret' => $caseSecret,
            ];
        });
    }
}

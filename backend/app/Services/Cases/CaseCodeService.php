<?php

namespace App\Services\Cases;

use App\Models\Report;
use Illuminate\Support\Str;

class CaseCodeService
{
    public function generate(): array
    {
        $prefix = config('shukta.case_code_prefix', 'SHK');
        $digits = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $suffix = strtoupper(Str::random(2));

        return ["{$prefix}-{$digits}-{$suffix}", Str::random(32)];
    }

    public function hash(string $value): string
    {
        return hash('sha256', $value);
    }

    public function findByCode(string $caseCode, string $caseSecret): ?Report
    {
        return Report::where('case_code_hash', $this->hash($caseCode))
            ->where('case_secret_hash', $this->hash($caseSecret))
            ->first();
    }
}

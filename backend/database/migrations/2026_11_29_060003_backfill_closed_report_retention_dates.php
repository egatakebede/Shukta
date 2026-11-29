<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $retentionDays = (int) config('shukta.retention_days', 90);

        DB::table('reports')
            ->where('status', '!=', 'closed')
            ->update(['retention_delete_at' => null]);

        DB::table('reports')
            ->where('status', 'closed')
            ->whereNotNull('closed_at')
            ->orderBy('id')
            ->chunkById(100, function ($reports) use ($retentionDays): void {
                foreach ($reports as $report) {
                    DB::table('reports')
                        ->where('id', $report->id)
                        ->update([
                            'retention_delete_at' => \Illuminate\Support\Carbon::parse($report->closed_at)
                                ->addDays($retentionDays),
                        ]);
                }
            });
    }

    public function down(): void
    {
    }
};

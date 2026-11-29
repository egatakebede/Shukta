<?php

namespace App\Console\Commands;

use App\Models\Report;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class PurgeExpiredReports extends Command
{
    protected $signature = 'reports:purge-expired';

    protected $description = 'Permanently remove closed reports after their retention period.';

    public function handle(): int
    {
        $purged = 0;

        Report::query()
            ->where('status', 'closed')
            ->whereNotNull('retention_delete_at')
            ->where('retention_delete_at', '<=', now())
            ->chunkById(100, function ($reports) use (&$purged): void {
                foreach ($reports as $report) {
                    $paths = $report->evidenceFiles()
                        ->withTrashed()
                        ->whereNotNull('disk_path')
                        ->pluck('disk_path')
                        ->all();

                    if ($paths !== []) {
                        Storage::disk('evidence')->delete($paths);
                    }

                    $report->delete();
                    $purged++;
                }
            });

        $this->info("Permanently deleted {$purged} expired report(s).");

        return self::SUCCESS;
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\CaseEvent;
use App\Models\Consent;
use App\Models\EvidenceFile;
use App\Models\Organization;
use App\Models\Report;
use App\Services\Cases\CaseCodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EvidenceController extends Controller
{
    public function __construct(private CaseCodeService $caseCodes) {}

    public function store(Request $request, Report $report): JsonResponse
    {
        $validated = $request->validate([
            'case_secret' => ['required', 'string'],
            'type' => ['required', 'in:screenshot,photo,voice,link,text'],
            'file' => ['required_if:type,screenshot,photo,voice', 'nullable', 'file', 'max:10240', 'mimetypes:audio/webm,audio/ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,image/jpeg,image/png,image/webp,application/pdf,video/mp4'],
            'link_url' => ['nullable', 'url', 'max:2048'],
            'text' => ['nullable', 'string', 'max:5000'],
        ]);

        if (! hash_equals($report->case_secret_hash, $this->caseCodes->hash($validated['case_secret']))) {
            abort(403, 'Invalid case secret.');
        }

        $evidence = EvidenceFile::create([
            'report_id' => $report->id,
            'type' => $validated['type'],
            'link_url' => $validated['link_url'] ?? null,
            'captured_at' => now(),
        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $disk = Storage::disk('evidence');
            $path = $disk->putFile("reports/{$report->id}", $file, ['visibility' => 'private']);

            $evidence->update([
                'disk_path' => $path,
                'original_filename' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size_bytes' => $file->getSize(),
                'sha256_hash' => hash_file('sha256', $file->getRealPath()),
            ]);
        }

        CaseEvent::create([
            'report_id' => $report->id,
            'actor_type' => 'survivor',
            'event_type' => 'evidence_added',
            'payload' => ['evidence_id' => $evidence->id, 'type' => $evidence->type],
        ]);

        return response()->json(['evidence_id' => $evidence->id], 201);
    }

    public function storeForReporter(Request $request, Report $report): JsonResponse
    {
        abort_unless($report->reporter_id === $request->user()->id, 403);

        $validated = $request->validate([
            'type' => ['required', 'in:screenshot,photo,voice,link,text'],
            'file' => ['required_if:type,screenshot,photo,voice', 'nullable', 'file', 'max:10240', 'mimetypes:audio/webm,audio/ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,image/jpeg,image/png,image/webp,application/pdf,video/mp4'],
            'link_url' => ['nullable', 'url', 'max:2048'],
            'text' => ['nullable', 'string', 'max:5000'],
        ]);

        $evidence = EvidenceFile::create([
            'report_id' => $report->id,
            'type' => $validated['type'],
            'link_url' => $validated['link_url'] ?? null,
            'captured_at' => now(),
        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $disk = Storage::disk('evidence');
            $path = $disk->putFile("reports/{$report->id}", $file, ['visibility' => 'private']);

            $evidence->update([
                'disk_path' => $path,
                'original_filename' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size_bytes' => $file->getSize(),
                'sha256_hash' => hash_file('sha256', $file->getRealPath()),
            ]);
        }

        CaseEvent::create([
            'report_id' => $report->id,
            'actor_type' => 'survivor',
            'event_type' => 'evidence_added',
            'payload' => ['evidence_id' => $evidence->id, 'type' => $evidence->type],
        ]);

        return response()->json(['evidence_id' => $evidence->id], 201);
    }

    public function download(Request $request, Report $report, EvidenceFile $evidence): StreamedResponse|JsonResponse
    {
        $user = $request->user();

        abort_unless($evidence->report_id === $report->id, 404);
        abort_unless($user->role === 'provider_staff' && $user->is_active && $user->organization_id, 403);
        abort_unless(
            Organization::query()
                ->whereKey($user->organization_id)
                ->where('status', 'approved')
                ->exists(),
            403,
            'Your organization is not currently approved.'
        );

        $consent = Consent::query()
            ->where('report_id', $report->id)
            ->where('organization_id', $user->organization_id)
            ->whereNull('withdrawn_at')
            ->first();

        abort_unless($consent && in_array('evidence', $consent->items_agreed ?? [], true), 403);

        CaseEvent::create([
            'report_id' => $report->id,
            'actor_type' => 'provider',
            'actor_id' => $user->id,
            'event_type' => 'evidence_downloaded',
            'payload' => ['evidence_id' => $evidence->id],
        ]);

        if (! $evidence->disk_path) {
            if ($evidence->link_url) {
                return response()->json(['url' => $evidence->link_url]);
            }

            return response()->json(['message' => 'Evidence content is unavailable.'], 404);
        }

        $disk = Storage::disk('evidence');
        abort_unless($disk->exists($evidence->disk_path), 404);

        $filename = $evidence->original_filename ?: "evidence-{$evidence->id}";

        $stream = $disk->readStream($evidence->disk_path);
        abort_unless(is_resource($stream), 404);

        return response()->streamDownload(
            function () use ($stream) {
                fpassthru($stream);
                fclose($stream);
            },
            $filename,
            ['Content-Type' => $evidence->mime_type ?: 'application/octet-stream']
        );
    }
}

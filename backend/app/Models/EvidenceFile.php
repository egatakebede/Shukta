<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class EvidenceFile extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'report_id', 'type', 'disk_path', 'original_filename',
        'mime_type', 'size_bytes', 'sha256_hash', 'link_url', 'captured_at',
    ];

    protected function casts(): array
    {
        return [
            'captured_at' => 'datetime',
        ];
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(Report::class);
    }
}

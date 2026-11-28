<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Consent extends Model
{
    use HasFactory;

    protected $fillable = [
        'report_id', 'organization_id', 'provider_id',
        'items_shown', 'items_agreed', 'agreed_at', 'withdrawn_at',
    ];

    protected function casts(): array
    {
        return [
            'items_shown'  => 'array',
            'items_agreed' => 'array',
            'agreed_at'    => 'datetime',
            'withdrawn_at' => 'datetime',
        ];
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(Report::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(Provider::class);
    }
}

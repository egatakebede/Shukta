<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UssdSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'session_id', 'phone_hash', 'current_step', 'state', 'status',
        'report_id', 'started_at', 'last_activity_at', 'expires_at',
    ];

    protected $hidden = ['phone_hash'];

    protected function casts(): array
    {
        return [
            'state'            => 'array',
            'started_at'       => 'datetime',
            'last_activity_at' => 'datetime',
            'expires_at'       => 'datetime',
        ];
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(Report::class);
    }
}

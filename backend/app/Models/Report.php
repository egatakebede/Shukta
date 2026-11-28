<?php

namespace App\Models;

use App\Models\User;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Report extends Model
{
    use HasFactory;

    protected $fillable = [
        'reporter_id',
        'case_code',
        'case_code_hash',
        'case_secret_hash',
        'channel',
        'abuse_type',
        'age_band',
        'region',
        'zone',
        'woreda',
        'language',
        'description',
        'reporter_name',
        'reporter_is_victim',
        'contact_method',
        'contact_phone',
        'safe_time',
        'phone_hash',
        'telegram_id_hash',
        'status',
        'consent_given_at',
        'submitted_at',
        'closed_at',
        'retention_delete_at',
    ];

    protected $hidden = [
        'case_code_hash',
        'case_secret_hash',
        'description',
        'reporter_name',
        'contact_phone',
        'phone_hash',
        'telegram_id_hash',
    ];

    protected function casts(): array
    {
        return [
            'description'         => 'encrypted',
            'reporter_name'       => 'encrypted',
            'contact_phone'       => 'encrypted',
            'reporter_is_victim'  => 'boolean',
            'consent_given_at'    => 'datetime',
            'submitted_at'        => 'datetime',
            'closed_at'           => 'datetime',
            'retention_delete_at' => 'datetime',
        ];
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function consents(): HasMany
    {
        return $this->hasMany(Consent::class);
    }

    public function evidenceFiles(): HasMany
    {
        return $this->hasMany(EvidenceFile::class);
    }

    public function caseEvents(): HasMany
    {
        return $this->hasMany(CaseEvent::class);
    }
}

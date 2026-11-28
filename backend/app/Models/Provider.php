<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Provider extends Model
{
    use HasFactory;

    protected $fillable = [
        'organization_id', 'name', 'service_type',
        'region', 'zone', 'woreda',
        'languages', 'capacity', 'capacity_updated_at',
        'opening_hours', 'address', 'is_active',
    ];

    protected $hidden = ['address'];

    protected function casts(): array
    {
        return [
            'languages'           => 'array',
            'address'             => 'encrypted',
            'capacity_updated_at' => 'datetime',
            'is_active'           => 'boolean',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
}

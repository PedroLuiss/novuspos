<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'device_id',
    'hostname',
    'platform',
    'os_name',
    'os_version',
    'arch',
    'cpu_model',
    'cpu_cores',
    'total_memory_bytes',
    'app_version',
    'packaged',
    'locale',
    'timezone',
    'branch',
    'station',
    'ip_address',
    'country',
    'region',
    'city',
    'isp',
    'first_seen_at',
    'last_seen_at',
    'disconnected_at',
])]
class DesktopDevice extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'packaged' => 'boolean',
            'cpu_cores' => 'integer',
            'total_memory_bytes' => 'integer',
            'first_seen_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'disconnected_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

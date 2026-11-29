<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'key',
    'enabled',
    'push_enabled',
    'push_title',
    'push_description',
    'email_enabled',
    'email_subject',
    'email_body',
])]
class NotificationTemplate extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'push_enabled' => 'boolean',
            'email_enabled' => 'boolean',
        ];
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['subject', 'body', 'body_text', 'audience', 'audience_label', 'status', 'recipients_count'])]
class AdminEmail extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'recipients_count' => 'integer',
        ];
    }
}

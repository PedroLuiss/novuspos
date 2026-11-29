<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Support\AdminNotificationActions;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminSaveNotificationPreferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'actions' => ['required', 'array'],
            'actions.*.action' => ['required', 'string', Rule::in(AdminNotificationActions::keys())],
            'actions.*.enabled' => ['required', 'boolean'],
        ];
    }
}

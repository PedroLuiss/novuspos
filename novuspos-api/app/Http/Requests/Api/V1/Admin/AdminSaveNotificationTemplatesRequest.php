<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Support\PaymentNotificationTemplates;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminSaveNotificationTemplatesRequest extends FormRequest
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
            'templates' => ['required', 'array'],
            'templates.*.key' => ['required', 'string', Rule::in(PaymentNotificationTemplates::keys())],
            'templates.*.enabled' => ['required', 'boolean'],
            'templates.*.pushEnabled' => ['required', 'boolean'],
            'templates.*.pushTitle' => ['required', 'string', 'max:255'],
            'templates.*.pushDescription' => ['required', 'string'],
            'templates.*.emailEnabled' => ['required', 'boolean'],
            'templates.*.emailSubject' => ['required', 'string', 'max:255'],
            'templates.*.emailBody' => ['required', 'string'],
        ];
    }
}

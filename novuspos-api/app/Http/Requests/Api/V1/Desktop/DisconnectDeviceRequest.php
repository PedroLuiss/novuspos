<?php

namespace App\Http\Requests\Api\V1\Desktop;

use Illuminate\Foundation\Http\FormRequest;

class DisconnectDeviceRequest extends FormRequest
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
            'device_id' => ['nullable', 'string', 'max:191'],
        ];
    }
}

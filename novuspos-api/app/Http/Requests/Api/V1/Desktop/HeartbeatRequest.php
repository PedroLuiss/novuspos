<?php

namespace App\Http\Requests\Api\V1\Desktop;

use Illuminate\Foundation\Http\FormRequest;

class HeartbeatRequest extends FormRequest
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
            'device_id' => ['required', 'string', 'max:191'],
            'hostname' => ['nullable', 'string', 'max:255'],
            'platform' => ['nullable', 'string', 'max:30'],
            'os_name' => ['nullable', 'string', 'max:255'],
            'os_version' => ['nullable', 'string', 'max:255'],
            'arch' => ['nullable', 'string', 'max:30'],
            'cpu_model' => ['nullable', 'string', 'max:255'],
            'cpu_cores' => ['nullable', 'integer', 'min:1', 'max:1024'],
            'total_memory_bytes' => ['nullable', 'integer', 'min:0'],
            'app_version' => ['nullable', 'string', 'max:30'],
            'packaged' => ['nullable', 'boolean'],
            'locale' => ['nullable', 'string', 'max:20'],
            'timezone' => ['nullable', 'string', 'max:64'],
            'branch' => ['nullable', 'string', 'max:255'],
            'station' => ['nullable', 'string', 'max:255'],
        ];
    }
}

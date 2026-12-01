<?php

namespace App\Http\Requests\Api\V1\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class ResetPasswordRequest extends FormRequest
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
            'token' => ['nullable', 'string', 'required_without:code'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string', Password::min(8)],
            'password_confirmation' => ['sometimes', 'same:password'],
            'code' => ['nullable', 'string', 'digits:6', 'required_without:token'],
        ];
    }
}

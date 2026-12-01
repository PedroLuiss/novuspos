<?php

namespace App\Http\Requests\Api\V1\Billing;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class StorePaymentRequest extends FormRequest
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
            'subscriptionId' => ['required'],
            'planId' => ['required', 'string'],
            'method' => ['required', 'string', 'max:50'],
            'reference' => ['required_without:parts', 'string', 'max:255'],
            'paidAt' => ['required_without:parts', 'date'],
            'bank' => ['required_without:parts', 'string', 'max:255'],
            'proofName' => ['nullable', 'string', 'max:255'],
            'proofDataUrl' => ['nullable', 'string', 'max:12000000'],
            'exchangeRate' => ['required_with:parts', 'numeric', 'gt:0'],
            'amountBsTotal' => ['required_with:parts', 'numeric', 'gt:0'],
            'parts' => ['sometimes', 'array', 'min:1'],
            'parts.*.reference' => ['required_with:parts', 'string', 'regex:/^\d{6,20}$/'],
            'parts.*.paidAt' => ['required_with:parts', 'date', 'before_or_equal:today'],
            'parts.*.bankCode' => ['required_with:parts', 'string', 'size:4', 'regex:/^\d{4}$/'],
            'parts.*.bankName' => ['required_with:parts', 'string', 'max:255'],
            'parts.*.amountBs' => ['required_with:parts', 'numeric', 'gt:0'],
            'parts.*.proofName' => ['required_with:parts', 'string', 'max:255'],
            'parts.*.proofDataUrl' => ['required_with:parts', 'string', 'regex:/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/', 'max:12000000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $parts = $this->input('parts', []);
            if (! is_array($parts)) {
                return;
            }

            $proofCharacters = array_sum(array_map(
                static fn ($part): int => is_array($part) && is_string($part['proofDataUrl'] ?? null)
                    ? strlen($part['proofDataUrl'])
                    : 0,
                $parts,
            ));

            if ($proofCharacters > 5_500_000) {
                $validator->errors()->add('parts', 'El conjunto de comprobantes es demasiado grande. Reduce el tamaño de las imágenes.');
            }
        });
    }
}

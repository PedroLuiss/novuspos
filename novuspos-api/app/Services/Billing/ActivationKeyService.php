<?php

namespace App\Services\Billing;

use App\Models\Subscription;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ActivationKeyService
{
    public function currentOrIssue(Subscription $subscription): string
    {
        return DB::transaction(function () use ($subscription): string {
            $locked = Subscription::query()->lockForUpdate()->findOrFail($subscription->getKey());

            if ($locked->activation_key !== null && $locked->activation_key_hash !== null) {
                $key = Crypt::decryptString($locked->activation_key);
                $expectedHash = hash('sha256', $key);

                if (! hash_equals($locked->activation_key_hash, $expectedHash)) {
                    throw new RuntimeException('La clave de activación almacenada no superó la validación de integridad.');
                }

                return $key;
            }

            return $this->rotate($locked);
        });
    }

    public function rotate(Subscription $subscription): string
    {
        $random = strtoupper(bin2hex(random_bytes(16)));
        $key = 'NVUS-'.implode('-', str_split($random, 4));

        $subscription->forceFill([
            'activation_key' => Crypt::encryptString($key),
            'activation_key_hash' => hash('sha256', $key),
        ])->save();

        return $key;
    }
}

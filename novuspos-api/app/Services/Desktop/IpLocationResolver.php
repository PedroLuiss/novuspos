<?php

namespace App\Services\Desktop;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Resuelve la ubicación aproximada de una IP pública sin bloquear el heartbeat.
 * Las IP privadas/loopback (LAN, desarrollo, pruebas) se resuelven como red local.
 */
class IpLocationResolver
{
    private const ENDPOINT = 'https://ipwho.is/%s';

    /**
     * @return array{country: ?string, region: ?string, city: ?string, isp: ?string, local: bool}
     */
    public function resolve(?string $ip): array
    {
        $empty = ['country' => null, 'region' => null, 'city' => null, 'isp' => null, 'local' => false];

        if ($ip === null || $ip === '') {
            return $empty;
        }

        if (! $this->isPublicIp($ip)) {
            return ['country' => 'Red local', 'region' => null, 'city' => null, 'isp' => null, 'local' => true];
        }

        return Cache::remember('geoip:'.$ip, now()->addHours(12), function () use ($ip): array {
            try {
                $response = Http::timeout(3)
                    ->acceptJson()
                    ->get(sprintf(self::ENDPOINT, $ip));

                if (! $response->successful() || $response->json('success') === false) {
                    return ['country' => null, 'region' => null, 'city' => null, 'isp' => null, 'local' => false];
                }

                return [
                    'country' => $this->text($response->json('country')),
                    'region' => $this->text($response->json('region')),
                    'city' => $this->text($response->json('city')),
                    'isp' => $this->text($response->json('connection.isp')),
                    'local' => false,
                ];
            } catch (Throwable) {
                return ['country' => null, 'region' => null, 'city' => null, 'isp' => null, 'local' => false];
            }
        });
    }

    private function isPublicIp(string $ip): bool
    {
        return filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        ) !== false;
    }

    private function text(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }
}

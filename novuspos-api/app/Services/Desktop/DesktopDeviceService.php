<?php

namespace App\Services\Desktop;

use App\Contracts\Repositories\DesktopDeviceRepositoryInterface;
use App\Models\DesktopDevice;
use App\Models\User;

/**
 * Presencia de las terminales de escritorio vinculadas a una cuenta.
 * El escritorio envía un heartbeat periódico; si deja de llegar (o se cierra
 * la cuenta) el panel muestra la aplicación como desconectada.
 */
class DesktopDeviceService
{
    /** Minutos sin heartbeat antes de considerar el equipo desconectado. */
    private const ONLINE_WINDOW_MINUTES = 2;

    public function __construct(
        private readonly DesktopDeviceRepositoryInterface $repository,
        private readonly IpLocationResolver $locationResolver,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public function heartbeat(User $user, array $payload, ?string $ip): DesktopDevice
    {
        $deviceId = (string) $payload['device_id'];
        $location = $this->locationResolver->resolve($ip);

        $attributes = [
            'hostname' => $this->text($payload['hostname'] ?? null),
            'platform' => $this->text($payload['platform'] ?? null),
            'os_name' => $this->text($payload['os_name'] ?? null),
            'os_version' => $this->text($payload['os_version'] ?? null),
            'arch' => $this->text($payload['arch'] ?? null),
            'cpu_model' => $this->text($payload['cpu_model'] ?? null),
            'cpu_cores' => isset($payload['cpu_cores']) ? (int) $payload['cpu_cores'] : null,
            'total_memory_bytes' => isset($payload['total_memory_bytes'])
                ? (int) $payload['total_memory_bytes']
                : null,
            'app_version' => $this->text($payload['app_version'] ?? null),
            'packaged' => (bool) ($payload['packaged'] ?? false),
            'locale' => $this->text($payload['locale'] ?? null),
            'timezone' => $this->text($payload['timezone'] ?? null),
            'branch' => $this->text($payload['branch'] ?? null),
            'station' => $this->text($payload['station'] ?? null),
            'ip_address' => $ip,
        ];

        foreach (['country', 'region', 'city', 'isp'] as $field) {
            if (! empty($location[$field])) {
                $attributes[$field] = $location[$field];
            }
        }

        return $this->repository->upsertHeartbeat($user->id, $deviceId, $attributes);
    }

    public function disconnect(User $user, ?string $deviceId = null): void
    {
        $this->repository->markDisconnected($user->id, $deviceId);
    }

    /**
     * @return array<string, mixed>
     */
    public function summaryForUser(User $user): array
    {
        $device = $this->repository->latestForUser($user->id);

        return $device === null ? $this->emptySummary() : $this->summary($device);
    }

    /**
     * Return only private IPv4 addresses of this account's recently active desktops.
     *
     * @return array<int, string>
     */
    public function lanAddressesForUser(User $user): array
    {
        $addresses = [];
        foreach (
            $this->repository->onlineForUser(
                $user->id,
                now()->subMinutes(self::ONLINE_WINDOW_MINUTES),
            ) as $device
        ) {
            $address = $device->ip_address;
            if (! is_string($address) || ! $this->isPrivateIpv4($address)) {
                continue;
            }
            $addresses[] = $address;
        }

        return array_values(array_unique($addresses));
    }

    /**
     * @return array<string, mixed>
     */
    public function summary(DesktopDevice $device): array
    {
        $connected = $device->disconnected_at === null
            && $device->last_seen_at !== null
            && $device->last_seen_at->greaterThan(now()->subMinutes(self::ONLINE_WINDOW_MINUTES));

        return [
            'connected' => $connected,
            'status' => $connected ? 'connected' : 'disconnected',
            'deviceId' => $device->device_id,
            'hostname' => $device->hostname,
            'platform' => $device->platform,
            'osName' => $device->os_name,
            'osVersion' => $device->os_version,
            'arch' => $device->arch,
            'cpuModel' => $device->cpu_model,
            'cpuCores' => $device->cpu_cores,
            'totalMemoryBytes' => $device->total_memory_bytes,
            'appVersion' => $device->app_version,
            'packaged' => $device->packaged,
            'locale' => $device->locale,
            'timezone' => $device->timezone,
            'branch' => $device->branch,
            'station' => $device->station,
            'ipAddress' => $device->ip_address,
            'country' => $device->country,
            'region' => $device->region,
            'city' => $device->city,
            'isp' => $device->isp,
            'firstSeenAt' => $device->first_seen_at?->toISOString(),
            'lastSeenAt' => $device->last_seen_at?->toISOString(),
            'disconnectedAt' => $device->disconnected_at?->toISOString(),
            'onlineWindowMinutes' => self::ONLINE_WINDOW_MINUTES,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function emptySummary(): array
    {
        return [
            'connected' => false,
            'status' => 'disconnected',
            'deviceId' => null,
            'hostname' => null,
            'platform' => null,
            'osName' => null,
            'osVersion' => null,
            'arch' => null,
            'cpuModel' => null,
            'cpuCores' => null,
            'totalMemoryBytes' => null,
            'appVersion' => null,
            'packaged' => false,
            'locale' => null,
            'timezone' => null,
            'branch' => null,
            'station' => null,
            'ipAddress' => null,
            'country' => null,
            'region' => null,
            'city' => null,
            'isp' => null,
            'firstSeenAt' => null,
            'lastSeenAt' => null,
            'disconnectedAt' => null,
            'onlineWindowMinutes' => self::ONLINE_WINDOW_MINUTES,
        ];
    }

    private function text(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : mb_substr($value, 0, 255);
    }

    private function isPrivateIpv4(string $address): bool
    {
        if (filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) === false) {
            return false;
        }
        $octets = array_map('intval', explode('.', $address));

        return $octets[0] === 10
            || ($octets[0] === 172 && $octets[1] >= 16 && $octets[1] <= 31)
            || ($octets[0] === 192 && $octets[1] === 168);
    }
}

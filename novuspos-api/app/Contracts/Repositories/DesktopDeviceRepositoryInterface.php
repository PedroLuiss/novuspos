<?php

namespace App\Contracts\Repositories;

use App\Models\DesktopDevice;

interface DesktopDeviceRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function upsertHeartbeat(int $userId, string $deviceId, array $attributes): DesktopDevice;

    public function latestForUser(int $userId): ?DesktopDevice;

    /**
     * @return array<int, DesktopDevice>
     */
    public function onlineForUser(int $userId, \DateTimeInterface $lastSeenAfter): array;

    public function markDisconnected(int $userId, ?string $deviceId = null): void;
}

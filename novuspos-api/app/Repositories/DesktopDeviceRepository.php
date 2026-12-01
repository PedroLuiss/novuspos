<?php

namespace App\Repositories;

use App\Contracts\Repositories\DesktopDeviceRepositoryInterface;
use App\Models\DesktopDevice;

class DesktopDeviceRepository implements DesktopDeviceRepositoryInterface
{
    public function upsertHeartbeat(int $userId, string $deviceId, array $attributes): DesktopDevice
    {
        $device = DesktopDevice::query()->firstOrNew([
            'user_id' => $userId,
            'device_id' => $deviceId,
        ]);

        if (! $device->exists) {
            $device->first_seen_at = now();
        }

        $device->fill($attributes);
        $device->last_seen_at = now();
        $device->disconnected_at = null;
        $device->save();

        return $device;
    }

    public function latestForUser(int $userId): ?DesktopDevice
    {
        return DesktopDevice::query()
            ->where('user_id', $userId)
            ->latest('last_seen_at')
            ->latest('id')
            ->first();
    }

    public function markDisconnected(int $userId, ?string $deviceId = null): void
    {
        $query = DesktopDevice::query()->where('user_id', $userId);

        if ($deviceId !== null && $deviceId !== '') {
            $query->where('device_id', $deviceId);
        }

        $query->update(['disconnected_at' => now()]);
    }
}

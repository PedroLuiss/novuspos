<?php

namespace App\Services\Admin;

use App\Models\AdminNotificationPreference;
use App\Support\AdminNotificationActions;
use Illuminate\Support\Facades\DB;

class AdminNotificationPreferenceService
{
    /**
     * Catálogo de acciones con su estado actual. Las acciones nuevas aparecen
     * automáticamente aunque todavía no tengan fila en la base de datos.
     *
     * @return array{actions: array<int, array<string, mixed>>}
     */
    public function all(): array
    {
        $enabled = AdminNotificationPreference::query()->pluck('enabled', 'action');

        $actions = [];
        foreach (AdminNotificationActions::definitions() as $key => $definition) {
            $actions[] = [
                'action' => $key,
                'label' => (string) $definition['label'],
                'description' => (string) $definition['description'],
                'icon' => (string) $definition['icon'],
                'type' => (string) $definition['type'],
                'link' => (string) $definition['link'],
                'linkLabel' => (string) $definition['linkLabel'],
                'enabled' => (bool) ($enabled[$key] ?? $definition['defaultEnabled']),
            ];
        }

        return ['actions' => $actions];
    }

    public function isEnabled(string $action): bool
    {
        $preference = AdminNotificationPreference::query()->where('action', $action)->first();

        if ($preference) {
            return $preference->enabled;
        }

        return (bool) (AdminNotificationActions::definition($action)['defaultEnabled'] ?? false);
    }

    /**
     * @param  array<int, array<string, mixed>>  $actions
     * @return array{actions: array<int, array<string, mixed>>}
     */
    public function save(array $actions): array
    {
        $now = now();
        $rows = [];

        foreach ($actions as $item) {
            $action = (string) ($item['action'] ?? '');
            if (! AdminNotificationActions::exists($action)) {
                continue;
            }

            $rows[] = [
                'action' => $action,
                'enabled' => (bool) ($item['enabled'] ?? false),
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        if ($rows !== []) {
            DB::table('admin_notification_preferences')->upsert($rows, ['action'], ['enabled', 'updated_at']);
        }

        return $this->all();
    }
}

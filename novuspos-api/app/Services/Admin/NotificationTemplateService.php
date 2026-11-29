<?php

namespace App\Services\Admin;

use App\Models\NotificationTemplate;
use App\Support\PaymentNotificationTemplates;
use Illuminate\Support\Facades\DB;

class NotificationTemplateService
{
    /**
     * Catálogo completo: valores por defecto del registro + personalizaciones guardadas.
     *
     * @return array{templates: array<int, array<string, mixed>>}
     */
    public function all(): array
    {
        $saved = NotificationTemplate::query()->get()->keyBy('key');
        $templates = [];

        foreach (PaymentNotificationTemplates::definitions() as $key => $definition) {
            $row = $saved->get($key);

            $templates[] = [
                'key' => $key,
                'label' => (string) $definition['label'],
                'description' => (string) $definition['description'],
                'icon' => (string) $definition['icon'],
                'type' => (string) $definition['type'],
                'link' => (string) $definition['link'],
                'linkLabel' => (string) $definition['linkLabel'],
                'enabled' => (bool) ($row?->enabled ?? true),
                'pushEnabled' => (bool) ($row?->push_enabled ?? true),
                'pushTitle' => (string) ($row?->push_title ?? $definition['pushTitle']),
                'pushDescription' => (string) ($row?->push_description ?? $definition['pushDescription']),
                'emailEnabled' => (bool) ($row?->email_enabled ?? true),
                'emailSubject' => (string) ($row?->email_subject ?? $definition['emailSubject']),
                'emailBody' => (string) ($row?->email_body ?? $definition['emailBody']),
            ];
        }

        return ['templates' => $templates];
    }

    /**
     * Devuelve la plantilla activa para una acción, o null si está desactivada.
     *
     * @return array<string, mixed>|null
     */
    public function active(string $key): ?array
    {
        foreach ($this->all()['templates'] as $template) {
            if ($template['key'] === $key && $template['enabled']) {
                return $template;
            }
        }

        return null;
    }

    /**
     * @param  array<int, array<string, mixed>>  $templates
     * @return array{templates: array<int, array<string, mixed>>}
     */
    public function save(array $templates): array
    {
        $now = now();
        $rows = [];

        foreach ($templates as $item) {
            $key = (string) ($item['key'] ?? '');
            if (! PaymentNotificationTemplates::exists($key)) {
                continue;
            }

            $rows[] = [
                'key' => $key,
                'enabled' => (bool) ($item['enabled'] ?? false),
                'push_enabled' => (bool) ($item['pushEnabled'] ?? false),
                'push_title' => (string) ($item['pushTitle'] ?? ''),
                'push_description' => (string) ($item['pushDescription'] ?? ''),
                'email_enabled' => (bool) ($item['emailEnabled'] ?? false),
                'email_subject' => (string) ($item['emailSubject'] ?? ''),
                'email_body' => (string) ($item['emailBody'] ?? ''),
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        if ($rows !== []) {
            DB::table('notification_templates')->upsert($rows, ['key'], [
                'enabled',
                'push_enabled',
                'push_title',
                'push_description',
                'email_enabled',
                'email_subject',
                'email_body',
                'updated_at',
            ]);
        }

        return $this->all();
    }

    /**
     * Reemplaza marcadores `{clave}` por los valores del contexto.
     *
     * @param  array<string, mixed>  $context
     */
    public function render(string $template, array $context): string
    {
        return (string) preg_replace_callback(
            '/\{(\w+)\}/',
            fn (array $matches): string => (string) ($context[$matches[1]] ?? ''),
            $template,
        );
    }
}

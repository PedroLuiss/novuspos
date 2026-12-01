<?php

namespace App\Services\Admin;

use App\Events\AdminActivityNotificationCreated;
use App\Models\AdminActivityNotification;
use App\Support\AdminNotificationActions;
use App\Support\SafeBroadcast;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class AdminActivityNotificationService
{
    public function __construct(
        private readonly AdminNotificationPreferenceService $preferences,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function list(array $filters): array
    {
        $page = max(1, (int) ($filters['page'] ?? 1));
        $pageSize = (int) ($filters['pageSize'] ?? 20);
        $pageSize = in_array($pageSize, [20, 50, 100], true) ? $pageSize : 20;
        $search = trim((string) ($filters['search'] ?? ''));
        $action = (string) ($filters['action'] ?? '');
        $status = (string) ($filters['status'] ?? 'all');

        $query = AdminActivityNotification::query()->with('actor');

        if ($action !== '' && $action !== 'all') {
            $query->where('action', $action);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status === 'unread') {
            $query->whereNull('read_at');
        } elseif ($status === 'read') {
            $query->whereNotNull('read_at');
        }

        $query->orderByRaw('CASE WHEN read_at IS NULL THEN 0 ELSE 1 END ASC')
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        /** @var LengthAwarePaginator $paginator */
        $paginator = $query->paginate($pageSize, ['*'], 'page', $page);

        return [
            'items' => $paginator->getCollection()->map(fn (AdminActivityNotification $notification): array => $this->toArray($notification))->values()->all(),
            'total' => $paginator->total(),
            'page' => $paginator->currentPage(),
            'pageSize' => $paginator->perPage(),
            'unreadCount' => $this->unreadCount(),
        ];
    }

    public function unreadCount(): int
    {
        return AdminActivityNotification::query()->whereNull('read_at')->count();
    }

    /**
     * @param  array<int, string|int>  $ids
     */
    public function markRead(array $ids): int
    {
        $notificationIds = collect($ids)
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values();

        if ($notificationIds->isEmpty()) {
            return 0;
        }

        return AdminActivityNotification::query()
            ->whereIn('id', $notificationIds)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    public function markAllRead(): int
    {
        return AdminActivityNotification::query()
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    /**
     * Crea y emite una notificación solo si la acción está activada.
     *
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>|null
     */
    public function notify(string $action, array $context = [], ?int $actorUserId = null): ?array
    {
        if (! AdminNotificationActions::exists($action) || ! $this->preferences->isEnabled($action)) {
            return null;
        }

        $definition = AdminNotificationActions::definition($action);

        $notification = AdminActivityNotification::query()->create([
            'action' => $action,
            'title' => $this->render((string) $definition['titleTemplate'], $context),
            'description' => $this->render((string) $definition['descriptionTemplate'], $context),
            'link' => (string) $definition['link'],
            'link_label' => (string) $definition['linkLabel'],
            'icon' => (string) $definition['icon'],
            'type' => (string) $definition['type'],
            'actor_user_id' => $actorUserId,
        ]);

        $payload = $this->toArray($notification->load('actor'));
        SafeBroadcast::dispatch(new AdminActivityNotificationCreated($payload));

        return $payload;
    }

    /**
     * Reemplaza marcadores `{clave}` por los valores del contexto.
     *
     * @param  array<string, mixed>  $context
     */
    private function render(string $template, array $context): string
    {
        return (string) preg_replace_callback(
            '/\{(\w+)\}/',
            fn (array $matches): string => (string) ($context[$matches[1]] ?? ''),
            $template,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function toArray(AdminActivityNotification $notification): array
    {
        $actor = $notification->actor;
        $actorLabel = $actor
            ? trim((string) $actor->name.' '.($actor->organization_name ? "({$actor->organization_name})" : ''))
            : '';

        return [
            'id' => (string) $notification->id,
            'action' => (string) $notification->action,
            'title' => (string) $notification->title,
            'description' => (string) $notification->description,
            'link' => (string) ($notification->link ?? ''),
            'linkLabel' => (string) ($notification->link_label ?? ''),
            'icon' => (string) ($notification->icon ?? 'campaign'),
            'type' => (string) $notification->type,
            'actorUser' => $actorLabel,
            'createdAt' => $notification->created_at ? $notification->created_at->toISOString() : now()->toISOString(),
            'isRead' => $notification->read_at !== null,
            'readAt' => $notification->read_at?->toISOString(),
        ];
    }
}

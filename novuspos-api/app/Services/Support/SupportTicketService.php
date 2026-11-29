<?php

namespace App\Services\Support;

use App\Contracts\Repositories\SupportTicketRepositoryInterface;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Admin\AdminActivityNotificationService;
use App\Support\AdminNotificationActions;
use Illuminate\Support\Str;

class SupportTicketService
{
    public function __construct(
        private readonly SupportTicketRepositoryInterface $supportTicketRepository,
        private readonly AdminActivityNotificationService $activityNotifications,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function submit(array $data, ?int $userId = null): array
    {
        $ticket = $this->supportTicketRepository->create([
            'user_id' => $userId,
            'reference' => $this->generateReference(),
            'email' => $data['email'],
            'topic' => $data['topic'],
            'subject' => $data['subject'],
            'description' => $data['description'],
            'source' => $data['source'] ?? 'web',
            'status' => 'open',
        ]);

        $user = $userId ? User::query()->find($userId) : null;

        $this->activityNotifications->notify(AdminNotificationActions::REPORT_RECEIVED, [
            'name' => $user?->name ?? $data['email'],
            'email' => $data['email'],
            'subject' => $data['subject'],
            'reference' => $ticket->reference,
            'topic' => $data['topic'],
        ], $userId);

        return $this->toArray($ticket);
    }

    /**
     * @return array<string, mixed>
     */
    private function toArray(SupportTicket $ticket): array
    {
        return [
            'id' => (string) $ticket->id,
            'reference' => $ticket->reference,
            'message' => 'Tu reporte fue recibido. Te responderemos pronto.',
        ];
    }

    private function generateReference(): string
    {
        return 'TK-'.strtoupper(Str::random(6));
    }
}

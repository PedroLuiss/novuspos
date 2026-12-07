<?php

namespace App\Services\Support;

use App\Contracts\Repositories\SupportTicketRepositoryInterface;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Admin\AdminActivityNotificationService;
use App\Support\AdminNotificationActions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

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
        $image = $data['image'] ?? null;
        $imagePath = $image instanceof UploadedFile
            ? $image->store('support-tickets', 'local')
            : null;

        if ($image !== null && (! $image instanceof UploadedFile || $imagePath === false)) {
            throw new RuntimeException('No se pudo guardar la imagen adjunta.');
        }

        try {
            $ticket = $this->supportTicketRepository->create([
                'user_id' => $userId,
                'reference' => $this->generateReference(),
                'email' => $data['email'],
                'topic' => $data['topic'],
                'subject' => $data['subject'],
                'description' => $data['description'],
                'image_path' => $imagePath,
                'source' => $data['source'] ?? 'web',
                'status' => 'open',
            ]);
        } catch (Throwable $exception) {
            if (is_string($imagePath)) {
                Storage::disk('local')->delete($imagePath);
            }

            throw $exception;
        }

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

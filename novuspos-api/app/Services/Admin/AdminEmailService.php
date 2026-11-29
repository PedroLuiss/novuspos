<?php

namespace App\Services\Admin;

use App\Mail\AdminCustomEmail;
use App\Models\AdminEmail;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class AdminEmailService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function list(array $filters): array
    {
        $page = max(1, (int) ($filters['page'] ?? 1));
        $pageSize = (int) ($filters['pageSize'] ?? 20);
        $pageSize = in_array($pageSize, [10, 20, 50, 100], true) ? $pageSize : 20;
        $search = trim((string) ($filters['search'] ?? ''));
        $audience = (string) ($filters['audience'] ?? '');

        $query = AdminEmail::query();

        if ($audience !== '') {
            $query->where('audience', $audience);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('body_text', 'like', "%{$search}%")
                    ->orWhere('audience_label', 'like', "%{$search}%");
            });
        }

        /** @var LengthAwarePaginator $paginator */
        $paginator = $query->latest('id')->paginate($pageSize, ['*'], 'page', $page);

        $totalEmails = AdminEmail::query()->count();
        $totalRecipients = (int) AdminEmail::query()->sum('recipients_count');
        $lastEmail = AdminEmail::query()->latest('id')->first();

        return [
            'items' => $paginator->getCollection()->map(fn (AdminEmail $e): array => $this->toArray($e))->values()->all(),
            'total' => $paginator->total(),
            'page' => $paginator->currentPage(),
            'pageSize' => $paginator->perPage(),
            'stats' => [
                'totalEmails' => $totalEmails,
                'totalRecipients' => $totalRecipients,
                'lastSentAt' => $lastEmail?->created_at?->toISOString(),
                'lastAudienceLabel' => $lastEmail?->audience_label,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function create(array $data): array
    {
        $subject = trim((string) $data['subject']);
        $bodyHtml = (string) $data['body'];
        $bodyText = $data['bodyText'] ?? strip_tags($bodyHtml);
        $audience = (string) ($data['audience'] ?? 'all');
        $audienceLabel = (string) ($data['audienceLabel'] ?? 'Todos los usuarios');
        $directEmail = isset($data['directEmail']) ? trim((string) $data['directEmail']) : null;

        $recipients = $this->resolveRecipients($audience, $directEmail);
        $sentCount = 0;
        $failedCount = 0;

        foreach ($recipients as $recipient) {
            $customizedHtml = $this->replacePlaceholders($bodyHtml, $recipient);
            $customizedSubject = $this->replacePlaceholders($subject, $recipient);

            try {
                Mail::to($recipient['email'])->send(new AdminCustomEmail(
                    subjectLine: $customizedSubject,
                    htmlBody: $customizedHtml,
                    recipientName: $recipient['name'],
                    businessName: $recipient['organization'] ?? '',
                ));
                $sentCount++;
            } catch (Throwable $e) {
                $failedCount++;
                Log::error('Fallo al enviar correo desde super admin', [
                    'email' => $recipient['email'],
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $status = 'sent';
        if ($failedCount > 0 && $sentCount === 0) {
            $status = 'failed';
        } elseif ($failedCount > 0) {
            $status = 'partial';
        }

        $email = AdminEmail::query()->create([
            'subject' => $subject,
            'body' => $bodyHtml,
            'body_text' => $bodyText,
            'audience' => $audience,
            'audience_label' => $audienceLabel,
            'status' => $status,
            'recipients_count' => max(1, $sentCount > 0 ? $sentCount : count($recipients)),
        ]);

        return $this->toArray($email);
    }

    /**
     * Enviar correo de prueba sin guardarlo en el historial ni enviarlo a clientes.
     *
     * @param  array{testEmail: string, subject: string, body: string}  $data
     * @return array{success: bool, message: string}
     */
    public function sendTest(array $data): array
    {
        $testEmail = trim((string) $data['testEmail']);
        $subject = '[PRUEBA] ' . trim((string) $data['subject']);
        $bodyHtml = (string) $data['body'];

        $sampleRecipient = [
            'name' => 'Usuario de Prueba',
            'email' => $testEmail,
            'organization' => 'Negocio Demostración',
            'plan' => 'Plan Pro Empresarial',
        ];

        $customizedHtml = $this->replacePlaceholders($bodyHtml, $sampleRecipient);
        $customizedSubject = $this->replacePlaceholders($subject, $sampleRecipient);

        try {
            Mail::to($testEmail)->send(new AdminCustomEmail(
                subjectLine: $customizedSubject,
                htmlBody: $customizedHtml,
                recipientName: $sampleRecipient['name'],
                businessName: $sampleRecipient['organization'],
            ));

            return [
                'success' => true,
                'message' => "Correo de prueba enviado exitosamente a {$testEmail}.",
            ];
        } catch (Throwable $e) {
            Log::error('Error al enviar correo de prueba', [
                'email' => $testEmail,
                'error' => $e->getMessage(),
            ]);

            return [
                'success' => false,
                'message' => "No se pudo enviar el correo de prueba: {$e->getMessage()}",
            ];
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function show(string|int $id): array
    {
        $email = AdminEmail::query()->findOrFail($id);

        return $this->toArray($email);
    }

    public function delete(string|int $id): bool
    {
        $email = AdminEmail::query()->findOrFail($id);

        return (bool) $email->delete();
    }

    /**
     * Resuelve los destinatarios según el segmento seleccionado.
     *
     * @return array<int, array{name: string, email: string, organization: string, plan: string}>
     */
    private function resolveRecipients(string $audience, ?string $directEmail): array
    {
        if ($directEmail && filter_var($directEmail, FILTER_VALIDATE_EMAIL)) {
            return [[
                'name' => 'Destinatario',
                'email' => $directEmail,
                'organization' => 'Directo',
                'plan' => 'General',
            ]];
        }

        // Caso usuario específico por ID
        if (is_numeric($audience) || (strlen($audience) > 0 && ! in_array($audience, ['all', 'active', 'trial'], true))) {
            $user = User::query()->find($audience);
            if ($user && $user->email) {
                return [[
                    'name' => (string) ($user->name ?? 'Usuario'),
                    'email' => (string) $user->email,
                    'organization' => (string) ($user->organization_name ?? ''),
                    'plan' => 'Actual',
                ]];
            }
        }

        // Caso solo usuarios activos con suscripción
        if ($audience === 'active') {
            $activeUserIds = Subscription::query()->where('status', 'active')->pluck('user_id')->all();
            /** @var Collection<int, User> $users */
            $users = User::query()
                ->whereIn('id', $activeUserIds)
                ->whereNotNull('email')
                ->where('email', '!=', '')
                ->get();

            return $users->map(fn (User $u): array => [
                'name' => (string) ($u->name ?? 'Usuario'),
                'email' => (string) $u->email,
                'organization' => (string) ($u->organization_name ?? ''),
                'plan' => 'Activo',
            ])->values()->all();
        }

        // Caso usuarios en periodo de prueba / sin suscripción activa
        if ($audience === 'trial') {
            $activeUserIds = Subscription::query()->where('status', 'active')->pluck('user_id')->all();
            /** @var Collection<int, User> $users */
            $users = User::query()
                ->whereNotIn('id', $activeUserIds)
                ->whereNotNull('email')
                ->where('email', '!=', '')
                ->get();

            return $users->map(fn (User $u): array => [
                'name' => (string) ($u->name ?? 'Usuario'),
                'email' => (string) $u->email,
                'organization' => (string) ($u->organization_name ?? ''),
                'plan' => 'Prueba',
            ])->values()->all();
        }

        // Todos los usuarios registrados
        /** @var Collection<int, User> $users */
        $users = User::query()
            ->whereNotNull('email')
            ->where('email', '!=', '')
            ->get();

        if ($users->isEmpty()) {
            return [[
                'name' => 'Usuario NovusPOS',
                'email' => config('mail.from.address', 'admin@novuspos.com'),
                'organization' => 'NovusPOS',
                'plan' => 'Administrador',
            ]];
        }

        return $users->map(fn (User $u): array => [
            'name' => (string) ($u->name ?? 'Usuario'),
            'email' => (string) $u->email,
            'organization' => (string) ($u->organization_name ?? ''),
            'plan' => 'General',
        ])->values()->all();
    }

    /**
     * @param  array{name: string, email: string, organization?: string, plan?: string}  $recipient
     */
    private function replacePlaceholders(string $content, array $recipient): string
    {
        $replacements = [
            '{nombre}' => $recipient['name'] ?? 'Cliente',
            '{name}' => $recipient['name'] ?? 'Cliente',
            '{empresa}' => $recipient['organization'] ?? $recipient['name'] ?? 'Tu Empresa',
            '{organization}' => $recipient['organization'] ?? 'Tu Empresa',
            '{email}' => $recipient['email'] ?? '',
            '{correo}' => $recipient['email'] ?? '',
            '{plan}' => $recipient['plan'] ?? 'NovusPOS',
            '{fecha}' => now()->format('d/m/Y'),
            '{date}' => now()->format('d/m/Y'),
            '{year}' => now()->format('Y'),
        ];

        return str_replace(array_keys($replacements), array_values($replacements), $content);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(AdminEmail $email): array
    {
        return [
            'id' => (string) $email->id,
            'subject' => $email->subject,
            'body' => $email->body,
            'bodyText' => $email->body_text,
            'audience' => $email->audience,
            'audienceLabel' => $email->audience_label,
            'status' => $email->status ?? 'sent',
            'recipientsCount' => (int) ($email->recipients_count ?? 1),
            'createdAt' => $email->created_at?->toISOString() ?? now()->toISOString(),
        ];
    }
}

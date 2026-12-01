<?php

namespace App\Services\Billing;

use App\Events\UserNotificationCreated;
use App\Mail\PaymentReviewNotification;
use App\Models\Payment;
use App\Models\Plan;
use App\Services\Admin\AdminNotificationService;
use App\Services\Admin\NotificationTemplateService;
use App\Support\PaymentNotificationTemplates;
use App\Support\SafeBroadcast;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Avisa al cliente del resultado de la revisión de su pago: push + correo. */
class PaymentReviewNotificationService
{
    public function __construct(
        private readonly NotificationTemplateService $templates,
        private readonly AdminNotificationService $adminNotifications,
    ) {}

    public function notify(Payment $payment, bool $approved): void
    {
        $template = $this->templates->active(
            $approved ? PaymentNotificationTemplates::PAYMENT_APPROVED : PaymentNotificationTemplates::PAYMENT_REJECTED,
        );

        if (! $template) {
            return;
        }

        $user = $payment->user;
        if (! $user || ! $user->email) {
            return;
        }

        $planName = Plan::query()->where('slug', $payment->plan_slug ?? '')->value('name');
        $context = [
            'name' => (string) $user->name,
            'planName' => (string) ($planName ?? $payment->plan_slug ?? 'tu plan'),
            'amount' => number_format((float) $payment->amount, 2, '.', ''),
            'currency' => (string) ($payment->currency ?? 'USD'),
            'reason' => trim((string) ($payment->review_note ?? '')) ?: 'No se indicó un motivo.',
            'reference' => (string) ($payment->reference ?? ''),
            'renewsAt' => $payment->subscription?->renews_at?->format('d/m/Y') ?? '',
        ];

        if ($template['pushEnabled']) {
            $payload = $this->adminNotifications->create([
                'title' => $this->templates->render((string) $template['pushTitle'], $context),
                'description' => $this->templates->render((string) $template['pushDescription'], $context),
                'link' => (string) $template['link'],
                'linkLabel' => (string) $template['linkLabel'],
                'icon' => (string) $template['icon'],
                'type' => (string) $template['type'],
                'audience' => (string) $user->id,
                'audienceLabel' => (string) $user->name,
            ]);

            SafeBroadcast::dispatch(new UserNotificationCreated($payload));
        }

        if ($template['emailEnabled']) {
            $this->sendEmail($user->email, [
                'title' => $this->templates->render((string) $template['pushTitle'], $context),
                'body' => $this->templates->render((string) $template['emailBody'], $context),
                'subject' => $this->templates->render((string) $template['emailSubject'], $context),
            ]);
        }
    }

    /**
     * @param  array{title: string, body: string, subject: string}  $content
     */
    private function sendEmail(string $email, array $content): void
    {
        try {
            Mail::to($email)->send(new PaymentReviewNotification(
                $content['title'],
                $content['body'],
                $content['subject'],
            ));
        } catch (Throwable $exception) {
            // La revisión del pago no debe fallar por un problema de correo.
            Log::error('No se pudo enviar el aviso de pago por correo.', [
                'email' => $email,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}

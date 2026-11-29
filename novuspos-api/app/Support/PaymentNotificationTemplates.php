<?php

namespace App\Support;

/**
 * Catálogo de avisos que se envían al cliente tras revisar su pago.
 *
 * El super admin puede activarlos y personalizarlos desde Ajustes. Las
 * plantillas por defecto viven aquí; la base de datos solo guarda cambios.
 * Para agregar un aviso nuevo: nueva constante + definición + llamada a
 * `PaymentReviewNotificationService::notify()`.
 */
final class PaymentNotificationTemplates
{
    public const PAYMENT_APPROVED = 'payment_approved';

    public const PAYMENT_REJECTED = 'payment_rejected';

    /**
     * @return array<string, array<string, mixed>>
     */
    public static function definitions(): array
    {
        return [
            self::PAYMENT_APPROVED => [
                'label' => 'Pago aprobado',
                'description' => 'Se envía al cliente cuando apruebas su comprobante.',
                'icon' => 'check_circle',
                'type' => 'success',
                'link' => '/panel/suscripcion',
                'linkLabel' => 'Ver suscripción',
                'pushTitle' => 'Tu pago fue aprobado',
                'pushDescription' => 'Aprobamos tu pago del plan {planName} por {amount} {currency}. Tu suscripción está activa hasta {renewsAt}.',
                'emailSubject' => 'Pago aprobado - NovusPOS',
                'emailBody' => "Hola {name},\n\nAprobamos tu pago del plan {planName} por {amount} {currency} (referencia {reference}).\nTu suscripción está activa hasta {renewsAt}.\n\nGracias por usar NovusPOS.",
            ],
            self::PAYMENT_REJECTED => [
                'label' => 'Pago rechazado',
                'description' => 'Se envía al cliente cuando rechazas su comprobante e indicas el motivo.',
                'icon' => 'error',
                'type' => 'warning',
                'link' => '/panel/suscripcion',
                'linkLabel' => 'Ver suscripción',
                'pushTitle' => 'Tu pago fue rechazado',
                'pushDescription' => 'No pudimos aprobar tu pago del plan {planName}. Motivo: {reason}. Puedes reportar un nuevo pago desde tu panel.',
                'emailSubject' => 'Pago rechazado - NovusPOS',
                'emailBody' => "Hola {name},\n\nNo pudimos aprobar tu pago del plan {planName} por {amount} {currency} (referencia {reference}).\nMotivo: {reason}\n\nPuedes reportar un nuevo pago desde tu panel de NovusPOS.\n\nGracias por tu comprensión.",
            ],
        ];
    }

    public static function exists(string $key): bool
    {
        return array_key_exists($key, self::definitions());
    }

    /**
     * @return array<string, mixed>
     */
    public static function definition(string $key): array
    {
        return self::definitions()[$key] ?? [];
    }

    /**
     * @return array<int, string>
     */
    public static function keys(): array
    {
        return array_keys(self::definitions());
    }
}

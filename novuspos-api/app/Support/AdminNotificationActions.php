<?php

namespace App\Support;

/**
 * Registro único de las acciones que generan notificaciones para el super admin.
 *
 * Para agregar una nueva acción: crear una constante, una definición aquí y
 * invocar `notify()` desde el servicio que corresponda. El panel admin lee
 * este registro para pintar los switches de ajustes, por lo que no necesita
 * cambios en el front.
 */
final class AdminNotificationActions
{
    public const USER_REGISTERED = 'user_registered';

    public const SUBSCRIPTION_PAID = 'subscription_paid';

    public const REPORT_RECEIVED = 'report_received';

    /**
     * @return array<string, array<string, mixed>>
     */
    public static function definitions(): array
    {
        return [
            self::USER_REGISTERED => [
                'label' => 'Nuevo usuario registrado',
                'description' => 'Avisar cuando una persona crea una cuenta en NovusPOS.',
                'icon' => 'person_add',
                'type' => 'info',
                'link' => '/administracion/usuarios',
                'linkLabel' => 'Ver usuarios',
                'titleTemplate' => 'Nuevo usuario: {name}',
                'descriptionTemplate' => '{name} ({email}) creó una cuenta y comenzó su prueba de 30 días.',
                'defaultEnabled' => true,
            ],
            self::SUBSCRIPTION_PAID => [
                'label' => 'Pago de suscripción reportado',
                'description' => 'Avisar cuando un usuario reporta el pago de un plan.',
                'icon' => 'payments',
                'type' => 'success',
                'link' => '/administracion/pagos',
                'linkLabel' => 'Ver pagos',
                'titleTemplate' => 'Pago reportado: {name}',
                'descriptionTemplate' => '{name} reportó el pago del plan {planName} por {amount} {currency} (ref. {reference}).',
                'defaultEnabled' => true,
            ],
            self::REPORT_RECEIVED => [
                'label' => 'Reporte de usuario recibido',
                'description' => 'Avisar cuando un cliente envía un reporte o solicitud de soporte desde su panel.',
                'icon' => 'report_problem',
                'type' => 'warning',
                'link' => '/administracion/reportes',
                'linkLabel' => 'Ver reportes',
                'titleTemplate' => 'Nuevo reporte: {name}',
                'descriptionTemplate' => '{name} ({email}) envió el reporte "{subject}" (ref. {reference}).',
                'defaultEnabled' => true,
            ],
        ];
    }

    public static function exists(string $action): bool
    {
        return array_key_exists($action, self::definitions());
    }

    /**
     * @return array<string, mixed>
     */
    public static function definition(string $action): array
    {
        return self::definitions()[$action] ?? [];
    }

    /**
     * @return array<int, string>
     */
    public static function keys(): array
    {
        return array_keys(self::definitions());
    }
}

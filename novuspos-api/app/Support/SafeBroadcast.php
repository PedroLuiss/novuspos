<?php

namespace App\Support;

use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Emite eventos de broadcasting sin bloquear la operación principal.
 *
 * Si el servidor Reverb/Pusher no está disponible, el evento se registra en el
 * log y la respuesta HTTP continúa: el dato ya quedó persistido y la campana se
 * actualizará en la siguiente consulta.
 */
final class SafeBroadcast
{
    public static function dispatch(object $event): void
    {
        try {
            event($event);
        } catch (Throwable $exception) {
            Log::warning('No se pudo emitir el evento en tiempo real.', [
                'event' => $event::class,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}

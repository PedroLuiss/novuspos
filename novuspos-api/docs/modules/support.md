# Módulo: Support

## Propósito

Recibir reportes/tickets de soporte desde el panel web y avisar al super admin en tiempo real cuando llega un nuevo reporte.

## Estado

**Implementado (base).**

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---:|---|
| POST | `/api/v1/support/tickets` | Sí | Crea ticket de soporte. |

## Contrato Front

- `SUPPORT_ENDPOINTS.submit = /support/tickets`
- Front: `src/features/support/services/httpSupportGateway.ts`

## Request

```json
{
  "email":"user@example.com",
  "topic":"ventas",
  "subject":"Ayuda",
  "description":"Detalle...",
  "source":"web"
}
```

`topic`: `acceso|instalacion|ventas|inventario|tickets|otro`.

## Response 201

```json
{ "id":"1", "reference":"TK-ABC123", "message":"Tu reporte fue recibido. Te responderemos pronto." }
```

## Base de datos

Tabla `support_tickets`: user_id nullable, reference unique, email, topic, subject, description, source, status, timestamps.

## Archivos clave

- Controller: `Api/V1/Support/SupportTicketController`
- Service: `Services/Support/SupportTicketService`
- Repo: `SupportTicketRepository`
- Request: `StoreSupportTicketRequest`
- Notificación admin: `App\Support\AdminNotificationActions::REPORT_RECEIVED`, `App\Services\Admin\AdminActivityNotificationService`
- Tests: `tests/Feature/Api/V1/PanelEndpointsTest.php`, `tests/Feature/Api/V1/AdminActivityNotificationsTest.php`

## Notas

- El contrato frontend actual usa `id`, `reference`, `message`; no agregar campos requeridos sin versionar.
- Al crear un ticket se notifica al super admin en tiempo real mediante `AdminNotificationActions::REPORT_RECEIVED`. La acción se puede activar/desactivar desde **Ajustes → Notificaciones** del panel maestro.
- Si se agrega carga de adjuntos, documentar storage, MIME y tamaño máximo.

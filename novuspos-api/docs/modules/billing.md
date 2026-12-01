# Módulo: Billing (Planes, Suscripción, Pagos, Métodos)

## Propósito

Gestiona el catálogo de planes, métodos de pago, suscripción actual del usuario, reporte de pagos y revisión.

## Estado

**Implementado (base usuario).**

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---:|---|
| GET | `/api/v1/billing/plans` | No | Lista planes activos. |
| GET | `/api/v1/billing/payment-methods` | No | Lista métodos de pago activos. |
| GET | `/api/v1/billing/subscription` | Sí | Overview: `{plans, subscription, payments}`. |
| GET | `/api/v1/billing/payments` | Sí | Lista pagos del usuario. |
| POST | `/api/v1/billing/payments` | Sí | Registra pago (queda `pending_review`). |

## Contrato Front

- `BILLING_ENDPOINTS` en `novuspos-front/src/shared/services/endpoints.ts`
- Gateways: `httpPlansGateway`, `httpPaymentMethodsGateway`, `httpSubscriptionGateway`

## Shapes clave

### Plan
```json
{ "id":"novus-mensual","name":"NovusPOS Mensual","description":"...","price":4.99,"currency":"USD","interval":"month","features":[],"highlighted":true,"active":true }
```

### Subscription overview
```json
{ "plans":[...], "subscription":{ "id":"1","planId":"novus-mensual","status":"active","startedAt":"2026-11-27","renewsAt":"2026-12-27","amount":4.99,"currency":"USD" }, "payments":[...] }
```

### Submit payment request
```json
{ "subscriptionId":"1","planId":"novus-mensual","method":"mobile","reference":"123456","paidAt":"2026-11-27","bank":"Banco de Venezuela","proofName":"...","proofDataUrl":"..." }
```

## Base de datos

- `plans` (`slug`, name, description, price, currency, interval, features JSON, highlighted, active)
- `payment_methods` (`slug`, label, description, icon, active, rows JSON)
- `subscriptions` (user_id, plan_slug, status, started_at, renews_at, amount, currency)
- `payments` (subscription_id, user_id, plan_slug, reference, method, bank, paid_at, amount, currency, status, proof_name, proof_data_url, review_note)

## Archivos clave

- Controllers: `Api/V1/Billing/PlanController`, `PaymentMethodController`, `SubscriptionController`, `PaymentController`
- Services: `Services/Billing/PlanService`, `PaymentMethodService`, `SubscriptionService`
- Repos: `PlanRepository`, `PaymentMethodRepository`, `SubscriptionRepository`, `PaymentRepository`
- Requests: `StorePaymentRequest`. La evaluación del comprobante vive en `AdminReviewPaymentRequest` (`/admin/payments/{id}/review`).
- Seeders: `PlanSeeder`, `PaymentMethodSeeder`
- Tests: `tests/Feature/Api/V1/PanelEndpointsTest.php`, `tests/Feature/Api/V1/ProfileAndVerificationTest.php`, `tests/Feature/Api/V1/SubscriptionPlanSelectionTest.php`

## Reglas

- Si el super admin desactivó la suscripción del usuario (`status=inactive`), no se pueden reportar pagos hasta que la reactive; se responde 422 en `planId`. La desactivación temporal conserva la fecha de pago original.
- **Periodo de prueba configurable:** el super admin controla `trialDays` desde **Ajustes → Periodo de prueba** (`GET/PUT /admin/settings`). El valor predeterminado es 30 días; `0` desactiva la prueba. Se aplica al registrarse y solo afecta cuentas nuevas; las suscripciones existentes conservan su fecha. Durante una prueba activa (`subscription.isTrial = true`, sin pagos aprobados) el usuario puede elegir cualquier plan.
- Con un pago aprobado activo, **no puede reportar otro pago** (ni del plan vigente); el botón del panel se bloquea hasta `renewsAt`. Al vencer (`expired`/`cancelled` o fecha pasada), vuelven a estar disponibles todos los planes y se puede reportar un pago. Mientras hay un pago en `pending_review`, tampoco se aceptan nuevos reportes hasta que se evalúe.
- Referencia + banco duplicados para el mismo usuario se rechazan.
- El usuario solo **reporta** el pago (`POST /billing/payments`); aprobar o rechazar es exclusivo del super admin (`PATCH /admin/payments/{id}/review`). El pago aprobado activa la suscripción, actualiza plan/monto y recalcula `renewsAt` según intervalo. Tras la revisión se envían al cliente una notificación push y un correo configurables por el super admin; ver [modules/admin.md](admin.md).
- **Vigencia pagada:** al aprobar el super admin un pago, la suscripción empieza en la fecha de aprobación y su vencimiento se calcula según el intervalo del plan (un mes o un año). Con 0 días de prueba, la cuenta se registra vencida, no recibe clave de activación y debe verificar su correo antes de reportar el pago.

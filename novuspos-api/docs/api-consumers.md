# Consumidores de la API

La especificación OpenAPI se genera desde las rutas Laravel registradas. En desarrollo:

- Interfaz interactiva: `/docs/api`
- Documento OpenAPI JSON: `/docs/api.json`
- Base de rutas: `/api/v1`

La interfaz está restringida al entorno `local` por defecto. En otros entornos Scramble exige que la aplicación permita el gate `viewApiDocs`; no se publica la documentación abiertamente por defecto.

## Etiquetas de Swagger

- **01 - Escritorio:** operaciones consumidas por NovusPOS Desktop.
- **02 - Web:** operaciones consumidas por la landing, el panel de clientes o el panel Superadmin.
- Las operaciones compartidas aparecen en ambas etiquetas.
- **03 - Sin cliente confirmado:** fallback para que una ruta nueva no quede oculta; debe clasificarse en `ApiConsumerTagResolver`.

El mapeo exacto por método HTTP y ruta está en `app/Support/ApiConsumerTagResolver.php`. Las operaciones y esquemas se regeneran desde Laravel, así que las rutas que no estén registradas no se presentan como endpoints funcionales.

## Escritorio únicamente

| Método | Ruta |
|---|---|
| POST | `/api/v1/auth/verify-otp` |
| POST | `/api/v1/auth/consume-otp` |
| GET | `/api/v1/panel/desktop-devices/lan` |
| GET | `/api/v1/backups/download` |
| POST | `/api/v1/desktop-devices/heartbeat` |
| POST | `/api/v1/desktop-devices/disconnect` |
| GET | `/api/v1/landing/update/version` |
| GET | `/api/v1/landing/update/latest.yml` |

## Compartidos entre escritorio y web

| Método | Ruta |
|---|---|
| POST | `/api/v1/auth/login` |
| POST | `/api/v1/auth/logout` |
| GET | `/api/v1/auth/me` |
| POST | `/api/v1/auth/forgot-password` |
| GET | `/api/v1/panel/overview` |
| GET | `/api/v1/panel/notifications` |
| POST | `/api/v1/panel/notifications/mark-read` |
| GET | `/api/v1/backups/latest` |
| POST | `/api/v1/backups` |
| GET | `/api/v1/landing/download` |
| POST | `/api/v1/support/tickets` |

## Web únicamente

| Área | Métodos y rutas |
|---|---|
| Cuenta | `POST /api/v1/auth/register`, `POST /api/v1/auth/reset-password`, `PUT /api/v1/auth/profile`, `POST /api/v1/auth/email/verification-notification`, `POST /api/v1/auth/email/verification-session`, `GET /api/v1/auth/email/verify/{id}/{hash}` |
| Suscripción y pagos | `GET /api/v1/billing/exchange-rate`, `GET /api/v1/billing/payment-methods`, `GET /api/v1/billing/plans`, `GET /api/v1/billing/subscription`, `GET /api/v1/billing/payments`, `POST /api/v1/billing/payments` |
| Landing y tiempo real | `GET /api/v1/landing/config`, `POST /api/v1/broadcasting/auth` |
| Panel de cliente | `GET /api/v1/panel/desktop-device`, `GET /api/v1/panel/notifications/unread-count` |
| Superadmin | Todos los endpoints `/api/v1/admin/*`, protegidos por Sanctum y el rol `super-admin`. |

Las rutas de cuenta y panel protegidas usan Bearer token Sanctum. Los endpoints de Superadmin requieren además el rol `super-admin`; Swagger describe el esquema de autenticación pero no otorga permisos.

## Diferencia detectada en el cliente de escritorio

El cliente contiene una llamada a `POST /api/v1/auth/pin-login`, pero Laravel no registra esa ruta actualmente. Por eso no aparece en Swagger; debe implementarse o retirarse por separado antes de considerarla parte del contrato disponible.

# Módulo: Admin (Super Admin)

## Propósito

Panel de super administración para gestionar usuarios, pagos, reportes, notificaciones, correos, configuración, landing, planes y métodos de pago.

## Estado

**Implementado (base).**

## Autenticación

- `POST /api/v1/admin/login` (público): `{email,password}` → `{email,name,token}`. Solo usuarios con rol `super-admin`.
- Resto de endpoints admin: `auth:sanctum` + rol `super-admin` (middleware `role:super-admin`).

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/admin/login` | Login admin |
| GET | `/api/v1/admin/overview` | KPIs y resumen |
| GET | `/api/v1/admin/payments` | Pagos paginados + summary |
| POST | `/api/v1/admin/payments` | Registrar pago manual para un usuario (puede activar suscripción) |
| PATCH | `/api/v1/admin/payments/{payment}/review` | Aprobar/rechazar pago |
| GET | `/api/v1/admin/users` | Usuarios paginados + summary |
| POST | `/api/v1/admin/users` | Crear usuario cliente desde el panel admin |
| GET | `/api/v1/admin/users/options` | Opciones ligeras `{id,businessName,name,email}`. Filtro: `withoutActiveSubscription=1` para excluir usuarios con suscripción activa |
| PATCH | `/api/v1/admin/users/{user}` | Actualizar usuario |
| PATCH | `/api/v1/admin/users/{user}/subscription` | Activar/desactivar suscripción de cualquier usuario (`{planId?,active}`); la desactivación es temporal |
| GET | `/api/v1/admin/reports` | Reportes/tickets paginados (read-only) |
| GET | `/api/v1/admin/reports/{ticket}/image` | Imagen adjunta del reporte; almacenamiento privado, solo Superadmin |
| GET | `/api/v1/admin/notifications` | Notificaciones paginadas |
| POST | `/api/v1/admin/notifications` | Crear notificación; emite `UserNotificationCreated` por WebSocket a los canales `private-notifications.all` o `private-notifications.{userId}` |
| GET | `/api/v1/admin/activity-notifications` | Bandeja del super admin: acciones de usuarios; `page`, `pageSize`, `search`, `action`, `status=all\|unread\|read`. No leídas primero |
| GET | `/api/v1/admin/activity-notifications/unread-count` | `{unreadCount}` |
| POST | `/api/v1/admin/activity-notifications/mark-read` | `{ids:number[]}` o `{all:true}` → `{marked,unreadCount}` |
| GET | `/api/v1/admin/notification-preferences` | `{actions:[{action,label,description,icon,type,link,linkLabel,enabled}]}` |
| PUT | `/api/v1/admin/notification-preferences` | `{actions:[{action,enabled}]}` → catálogo actualizado |
| GET | `/api/v1/admin/notification-templates` | Plantillas editables de push/correo para aprobación y rechazo de pagos |
| PUT | `/api/v1/admin/notification-templates` | `{templates:[...]}` → catálogo actualizado |
| GET | `/api/v1/admin/emails` | Correos paginados |
| POST | `/api/v1/admin/emails` | Crear correo |
| GET | `/api/v1/admin/settings` | Obtener settings |
| PUT | `/api/v1/admin/settings` | Guardar settings |
| GET | `/api/v1/admin/landing` | Obtener config landing |
| PUT | `/api/v1/admin/landing` | Guardar config landing |
| GET | `/api/v1/admin/plans` | Listar planes (admin) |
| PUT | `/api/v1/admin/plans` | Reemplazar catálogo planes |
| PUT | `/api/v1/admin/payment-methods` | Reemplazar catálogo métodos pago |
| GET | `/api/v1/admin/profile` | Perfil del super admin |
| PUT | `/api/v1/admin/profile` | Actualizar perfil admin |
| PUT | `/api/v1/admin/profile/password` | Cambiar contraseña admin (8-20, sin contraseña actual) |

## Shapes clave

- **Overview**: `{totalUsers, unpaidUsers, pendingPayments, approvedPayments, revenueUsd, openReports, planSales:[{planName,count}], recentPayments: AdminPayment[]}`
- **PaymentPage**: `{items,total,page,pageSize,summary:{pending,approved,rejected,total}}`
- **AdminPayment**: `{id,userId,userName,planId,planName,method,reference,bank,paidAt,amount,currency,status(pending|approved|rejected),proofUrl,reviewNote?,createdAt}`
- **CreatePayment payload**: `{userId,planId,amount?,currency?,method,reference,bank?,paidAt,status(approved|pending),note?,proofDataUrl?}`. Si `status=approved`, crea/actualiza suscripción activa.
- **UserPage**: `{items,total,page,pageSize,summary:{active,pending,inactive,total}}`
- **AdminUser**: `{id,name,email,businessName,businessType,planId,planName,subscriptionStatus(active|pending|inactive|expired|cancelled),startedAt?,renewsAt?,joinedAt,lastPaymentAt,openReports}`
- **CreateUser payload**: `{name,email,password,businessName,businessType?}`. Crea usuario con rol `client`.
- **ReportPage**: `{items:[{id,userId,userName,subject,description,hasImage,source,status,createdAt}],total,page,pageSize,summary:{total,open,resolved,web,desktop}}`
- **NotificationPage/EmailPage**: `{items,total,page,pageSize}`
- **AdminActivityPage**: `{items,total,page,pageSize,unreadCount}`
- **AdminActivityNotification**: `{id,action,title,description,link,linkLabel,icon,type,actorUser,createdAt,isRead,readAt}`
- **NotificationTemplate**: `{key,label,description,icon,type,link,linkLabel,enabled,pushEnabled,pushTitle,pushDescription,emailEnabled,emailSubject,emailBody}`; contenedor `{templates}`. Marcadores admitidos: `{name}`, `{planName}`, `{amount}`, `{currency}`, `{reference}`, `{renewsAt}`, `{reason}`.
- **AdminSettings**: `{companyName,contactEmail,phone,address,loginPath}`
- **AdminProfile**: `{name,email}`; password: `{password,passwordConfirmation}` (8-20).

## Filtros/paginación

- `page`, `pageSize` (20|50|100), `search`.
- Payments: `status=pending|approved|rejected|all`.
- Users: `status=active|pending|inactive|expired|cancelled|all`.
- Reports: `source=web|desktop|all`, `status=open|resolved|all`.
- Notifications: `type=info|success|warning|all`, `audience`.
- Emails: `audience`.

## DB

- `admin_settings`, `admin_notifications`, `admin_emails`, `admin_activity_notifications`, `admin_notification_preferences`, `notification_templates` (migraciones nuevas).
- Reportes admin mapean `support_tickets`.
- Reutiliza `plans`, `payment_methods`, `landing_configs`, `payments`, `subscriptions`, `users`.

## Archivos clave

- Controllers: `app/Http/Controllers/Api/V1/Admin/*`
- Services: `app/Services/Admin/*`, `PlanService`, `PaymentMethodService`, `LandingConfigService`
- Requests: `app/Http/Requests/Api/V1/Admin/*`
- Routes: `routes/api.php` grupo `v1/admin`
- Seed: `RolePermissionSeeder` crea rol `super-admin` y admin por defecto.
- Tests: `tests/Feature/Api/V1/AdminPanelTest.php`, `AdminActivityNotificationsTest.php`, `PaymentReviewNotificationsTest.php`, `AdminSubscriptionToggleTest.php`
- Notificaciones actividad: `app/Support/AdminNotificationActions.php`, `app/Services/Admin/AdminActivityNotificationService.php`, `AdminNotificationPreferenceService.php`, `app/Events/AdminActivityNotificationCreated.php`
- Plantillas de pago: `app/Support/PaymentNotificationTemplates.php`, `app/Services/Admin/NotificationTemplateService.php`, `app/Services/Billing/PaymentReviewNotificationService.php`, `app/Mail/PaymentReviewNotification.php`

## Notas

- La evaluación manual del comprobante es **solo del super admin** mediante `/admin/payments/{id}/review`. El endpoint del cliente para aprobar/rechazar sus propios pagos fue eliminado: el panel del usuario solo muestra el estado `pending_review` y la nota de revisión.
- Las notificaciones creadas aquí llegan al panel del cliente en tiempo real; ver [modules/panel.md](panel.md) y la sección de broadcasting.
- **Actividad del super admin (tiempo real):** el registro de usuarios, el reporte de pagos de suscripción y los reportes de soporte recibidos crean `admin_activity_notifications` y emiten `AdminActivityNotificationCreated` (`ShouldBroadcastNow`, evento `admin.notification.created`) en el canal privado `private-admin-notifications`, autorizado solo para `super-admin` en `routes/channels.php`. El front del dueño escucha ese canal con su token Sanctum (misma configuración Reverb que el panel cliente).
- El registro de acciones es `App\Support\AdminNotificationActions`; agregar una acción nueva = nueva constante + definición (etiqueta, icono, tipo, enlace y plantillas `{marcador}`) + llamada a `notify()` en el servicio que corresponda. Los switches de ajustes se generan desde ese registro, así que no hay que tocar el front.
- Si una acción está desactivada en `admin_notification_preferences`, `notify()` no crea ni emite nada (valor por defecto `true`).
- **Resultado de la revisión de pagos:** al aprobar o rechazar (`/admin/payments/{id}/review`, y también al registrar un pago ya aprobado) se avisa al cliente por **push** (fila en `admin_notifications` con `audience = id` + `UserNotificationCreated` al canal `notifications.{userId}`) y por **correo** (`PaymentReviewNotification`). El rechazo incluye la nota de revisión como motivo. El dueño activa/desactiva cada aviso y edita título, mensaje, asunto y cuerpo en **Ajustes → Notificaciones de pagos** (`/admin/notification-templates`). Los textos por defecto viven en `PaymentNotificationTemplates`; la DB guarda solo personalizaciones. Si el envío de correo falla, se registra en logs pero la revisión no se revierte. Para correo real configurar `MAIL_MAILER=smtp` (por defecto `log` en local).
- **Desactivación temporal de suscripción:** `PATCH /users/{id}/subscription` con `active:false` cambia el estado a `inactive` y **conserva plan, `started_at` (fecha de pago), `renews_at`, monto y divisa**. Al volver a activar (incluso semanas después) se restaura `active` sin recalcular el periodo: el usuario conserva su fecha original de pago y vencimiento. Si el usuario no tiene suscripción, se crea una con el plan indicado; si estaba vencida/cancelada, se inicia un periodo nuevo desde hoy. `planId` es opcional: si se omite se usa el plan actual. Mientras está `inactive` el cliente no puede reportar pagos. Ver `tests/Feature/Api/V1/AdminSubscriptionToggleTest.php`.
- Status pago DB `pending_review` se expone como `pending` en admin.

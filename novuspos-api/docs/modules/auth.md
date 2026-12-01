# Módulo: Auth

## Propósito

Autenticación, perfil y verificación de correo para usuarios del ecosistema NovusPOS.

## Estado

**Implementado.**

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---:|---|
| POST | `/api/v1/auth/login` | No | Inicia sesión, devuelve token y usuario. |
| POST | `/api/v1/auth/register` | No | Registra usuario/negocio y devuelve token. |
| GET | `/api/v1/auth/me` | Sí | Devuelve usuario autenticado. |
| POST | `/api/v1/auth/logout` | Sí | Revoca token actual. |
| PUT | `/api/v1/auth/profile` | Sí | Actualiza perfil (sin email). |
| POST | `/api/v1/auth/email/verification-notification` | Sí | Envía correo de verificación. |
| GET | `/api/v1/auth/email/verify/{id}/{hash}` | No (signed) | Verifica correo y redirige al front. |
| POST | `/api/v1/auth/forgot-password` | No | Envía enlace web o código OTP al escritorio. |
| POST | `/api/v1/auth/verify-otp` | No | Verifica el código de recuperación del escritorio. |
| POST | `/api/v1/auth/reset-password` | No | Restablece contraseña por enlace web o código OTP y devuelve token + usuario. |

## Contrato Front

- `AUTH_ENDPOINTS` en `novuspos-front/src/shared/services/endpoints.ts`.
- User shape:

```json
{
  "id": "1",
  "name": "Roberto Morales",
  "email": "user@example.com",
  "organizationName": "Mi Negocio",
  "businessSector": "Abarrotes",
  "role": "client",
  "emailVerifiedAt": "2026-11-27T10:00:00.000000Z"
}
```

## Requests

- Login: `{ email, password }`
- Register: `{ name, organization_name|business, business_sector|sector, email, password }`
- Profile update: `{ name, organization_name, business_sector? }`
- Web forgot: `{ email }` sin `X-Client-Platform`; conserva el enlace de recuperación Laravel.
- Desktop forgot: `{ email }` con `X-Client-Platform: NovusPOS-Desktop`; envía un OTP de seis dígitos por SMTP.
- Desktop verify: `{ email, code }` con el mismo header. El código se almacena como hash, vence según `DESKTOP_PASSWORD_RESET_CODE_EXPIRE` (10 minutos por defecto), se bloquea después de cinco intentos fallidos y las rutas tienen límite de solicitudes.
- Web reset: `{ token, email, password }`.
- Desktop reset: `{ code, email, password, password_confirmation }`; el código se consume en la misma transacción que el cambio de contraseña y se revocan los tokens anteriores.

## Verificación de correo

- El super admin configura en Ajustes el periodo de prueba aplicado a los nuevos registros (30 días por defecto; 0 desactiva la prueba). Una cuenta con prueba activa no exige correo verificado para reportar pago; sin prueba, debe verificar el correo antes de pagar.
- El usuario puede solicitar verificación desde el panel (`POST /auth/email/verification-notification`).
- El enlace de verificación usa ruta firmada `verification.verify` y redirige a `${FRONTEND_URL}/auth/verificar-correo?status=verified|already_verified|invalid`.
- `User` implementa `MustVerifyEmail`.

## Base de datos

- `users`: name, organization_name, business_sector, email, email_verified_at, password, ...
- `personal_access_tokens` (Sanctum)
- `password_reset_tokens`
- `desktop_password_reset_codes` (email, hash del código, expiración; migración nueva)

## Archivos clave

- Controller: `app/Http/Controllers/Api/V1/AuthController.php`
- Service: `app/Services/Auth/AuthService.php`
- Repo: `app/Contracts/Repositories/UserRepositoryInterface.php`, `app/Repositories/UserRepository.php`
- Requests: `app/Http/Requests/Api/V1/Auth/*`
- Resource: `app/Http/Resources/Api/V1/UserResource.php`
- Provider: `app/Providers/AppServiceProvider.php` (URL de verificación)
- Tests: `tests/Feature/DesktopPasswordResetTest.php`, `tests/Feature/Api/V1/ProfileAndVerificationTest.php`

## Seguridad

- Sanctum Bearer tokens.
- Passwords hasheadas.
- Reset revoca tokens previos.
- El OTP del escritorio es independiente de los tokens de recuperación web.
- Verificación con URL firmada.
- Validación con Form Requests.
- SMTP se configura en `.env` con `MAIL_MAILER`, `MAIL_SCHEME`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` y `MAIL_FROM_ADDRESS`. No se guardan credenciales SMTP en el repositorio.

# 🔐 MÓDULO 01 — AUTH & SESSION MANAGEMENT (LOCAL-FIRST + LARAVEL BOOTSTRAP)

> **Contexto Modular:** Este documento contiene la arquitectura, contratos, integración con la API de Laravel y reglas del módulo de Autenticación, Sesión y Seguridad de NovusPOS.
> **Contexto Maestro:** Ver [`00-MASTER-CONTEXT.md`](./00-MASTER-CONTEXT.md) para estándares globales.

---

## 1. Responsabilidad y Modelo de Negocio

El acceso a NovusPOS opera con **dos sesiones diferenciadas**:

1. **Sesión de arranque (configuración de la cuenta):** al iniciar la app se usa el **mismo correo/contraseña de la landing**. Requiere internet. Valida la suscripción, acepta la clave de activación y selecciona la SQLite exclusiva de esa cuenta. Si se crea una base nueva o se restaura una base vacía, se inicia el catálogo de ejemplo con cinco productos y categorías, sin operadores demo ni fotos de productos.
2. **Sesión normal del POS:** tras configurar correctamente la cuenta, el dueño queda autenticado automáticamente como ADMIN local; en los siguientes arranques el operador ingresa con usuario/código o PIN contra la SQLite local de la cuenta, sin depender de la red.

Flujo:

1. **Registro en Landing Page Web:** El comercio se registra y adquiere su suscripción en la Landing Page (React Web + Laravel API).
2. **Primer arranque:** `BootstrapView` pide credenciales de la landing y valida `GET /panel/overview`. Consulta `GET /panel/desktop-devices/lan`, que devuelve únicamente las IP privadas de escritorios activos registrados para ese usuario/cuenta; prueba cada candidato con un ping LAN cifrado que verifica la misma cuenta y KEY. Si encuentra una Caja Maestra, afilia automáticamente este equipo como Satélite, conserva los datos de empresa conocidos y muestra el login normal para elegir un cajero/usuario de la Maestra; no vuelve a pedir los datos del negocio ni inicia sesión como ADMIN. Si la API de presencia no está disponible, conserva el descubrimiento UDP y el escaneo privado acotado como fallback. Si no encuentra Maestra, conserva el formulario para configurar una Caja Maestra o indicar manualmente la dirección de una Satélite. En la Caja Maestra se solicitan los datos de empresa, se sincroniza el ADMIN y se inicia su sesión sin volver a pedir la contraseña. La fecha de vencimiento (`dueAt`) se guarda localmente.
3. **Aislamiento por cuenta:** cada cuenta usa `userData/accounts/<accountId>/novuspos.sqlite`. Si la clave no pertenece a la suscripción o está vencida, aparece `ActivationGateView` (pantalla bloqueante) que exige reactivación con internet.
4. **Cambio de cuenta:** desde el login local o la pantalla de bloqueo, «Cerrar cuenta afiliada» solicita confirmación con el diálogo visual del escritorio e informa que generará/subirá un respaldo y eliminará los datos locales. Solo si la carga termina correctamente, elimina la carpeta local de la cuenta (SQLite, WAL/SHM y respaldos), la desvincula y reinicia el flujo de afiliación. Si falla el respaldo, conserva la afiliación y la base local.
5. **Operación diaria:** en la Maestra, el login local/PIN consulta SQLite. En una terminal Satélite, las credenciales se validan contra los usuarios activos de la Maestra mediante sesión LAN; requiere conectividad con la Maestra. Si no se detecta automáticamente, confirme que ambas PCs estén en la misma red local, que Windows permita conexiones entrantes a TCP 3001 en la Maestra y que el router no tenga aislamiento entre clientes Wi-Fi; también puede indicar la IP de la Maestra.
6. **Presencia del equipo:** mientras hay una cuenta activa, el escritorio envía un _heartbeat_ cada 45 s a Laravel. El panel web considera el sistema «conectado» si el último latido tiene menos de 2 minutos y no se registró una desconexión; el indicador de la barra lateral muestra «Aplicación conectada» o «Aplicación desconectada». Al configurar/reactivar la cuenta se envía un latido inmediato.
7. **Token afiliado rechazado:** un HTTP 401 en cualquier endpoint autenticado de la cuenta afiliada pausa el heartbeat, bloquea el POS y marca la cuenta para reautenticación. `BootstrapView` solicita iniciar sesión otra vez; al validar la misma cuenta se reutiliza su SQLite local. No se ejecuta «Cerrar cuenta afiliada» ni se elimina información. Los HTTP 403 por permisos no disparan este flujo.

> **Regla de oro:** La API de Laravel se consulta en el arranque (login remoto + licencia) y al activar/reactivan. El login diario del POS es 100% local contra la SQLite de la cuenta afiliada.

Para pruebas de afiliación desde otra PC, configura `VITE_API_BASE_URL` y
`NOVUS_API_URL` en `novus-post/.env` con la IP LAN del servidor Laravel, por ejemplo
`http://192.168.1.100:8001/api/v1`. Reinicia `npm run dev` o reconstruye la app para
que el endpoint quede aplicado al proceso principal.

---

## 2. Flujo de Autenticación

### 2.1 Login con credenciales (`auth:login`)

```text
LoginInput (emailOrUsername + password)
      │
      └─ userRepository.findByEmailOrUsername(identifier)
            ├─ Existe en SQLite de la cuenta afiliada + contraseña válida → sesión OK (sin red)
            └─ No existe / contraseña incorrecta → acceso rechazado
```

El login diario no llama a `POST /auth/login` ni crea usuarios locales desde credenciales remotas. Ese endpoint se reserva exclusivamente al flujo `bootstrap:*`; tras afiliación, `syncAdminCredentials` materializa al dueño como ADMIN local. Los operadores creados en la Maestra usan sus credenciales locales; las solicitudes de login de los Satélites se validan contra esa misma SQLite a través del RPC LAN cifrado.

### 2.2 Login rápido por PIN (`auth:loginPin`)

1. `findByPin(pin)` con `active = 1` → sesión inmediata contra SQLite de la cuenta afiliada.
2. No se consulta Laravel ni se aceptan PIN de una cuenta remota.
3. Sin PIN local → `PIN no reconocido en la cuenta afiliada de este equipo.`

### 2.3 Sesión en memoria

- `AuthService.currentUser` guarda la sesión local de la Maestra y se expone a través de `getSessionUser()`. Las llamadas LAN usan `AsyncLocalStorage` para aplicar al cajero remoto sus propios permisos sin sustituir la sesión local del operador de la Maestra; cada solicitud vuelve a comprobar que el usuario siga activo.
- La estación/caja de los usuarios locales se toma del campo `users.station`; los valores enviados por la pantalla de login o por el operador anterior no pueden sobrescribir la asignación guardada. El cambio de operador por PIN carga la caja del usuario autenticado.
- `UserService` usa esa sesión para autorizar todas las operaciones de usuarios (`role === 'ADMIN'`).
- `logout()` limpia la sesión de la terminal y solicita revocar la sesión LAN; si no hay conexión, queda revocada localmente y la sesión remota expira por tiempo.
- La recuperación OTP solo acepta correos de usuarios locales activos (ADMIN, SUPERVISOR o CASHIER). Laravel envía, verifica y consume el código; la nueva contraseña se guarda únicamente en la SQLite activa y no modifica la cuenta ni crea una sesión de Laravel. En Satélites, mantenimiento/recuperación se realiza desde la Maestra para no modificar una copia local desactualizada.

### 2.4 Arranque por cuenta afiliada (`bootstrap:*`)

```text
BootstrapGate
  ├─ bootstrap:getState → ¿hay cuenta activa?
  │     ├─ No → BootstrapView (login landing)
  │     │        ├─ ¿SQLite de la cuenta ya existe? → precarga empresa + solo key
  │     │        └─ No existe → empresa/bodega + key (catálogo de ejemplo)
  │     └─ Sí → verifica /panel/overview (si hay red)
  │              ├─ key vigente + suscripción active + dueAt futuro → LoginView local
  │              └─ vencida / inactiva / key cambiada / sin verificación → ActivationGateView
  └─ bootstrap:closeAccount → respaldo SQLite + upload obligatorio + desvinculación + eliminación de SQLite local + heartbeat de desconexión
```

- `bootstrap:login` consume `POST /auth/login` (respuesta **plana**: `{ token, user }`) y `GET /panel/overview`; no crea la afiliación hasta `bootstrap:configure`. Detecta la SQLite por el ID de la cuenta y precarga los datos de `business_settings`, usando la configuración afiliada y los datos vigentes del ADMIN como respaldo. Si no existe SQLite local ni se detecta una Caja Maestra en LAN, descarga el último respaldo verificado a una ruta temporal de la cuenta y lee de ahí los datos empresariales para mostrar el formulario precargado; no activa ni reemplaza la base hasta que se envía la configuración. La reafiliación muestra los datos guardados, no obliga a reescribirlos. Si no se trata de una Caja Maestra local existente, también consulta las IP privadas de escritorios activos afiliados al mismo usuario/cuenta en `GET /panel/desktop-devices/lan`, prueba cada una por RPC cifrado y entrega `discoveredMasterAddress` al renderer. Laravel filtra la respuesta a direcciones IPv4 privadas activas y no expone metadatos de hardware.
- `bootstrap:configure` valida la key contra `activationKey` de Laravel. Si se detectó una Maestra, afilia automáticamente como Satélite, evita pedir datos de empresa/PIN y no restaura el respaldo cloud en la SQLite satélite; las operaciones de negocio usan RPC cifrado contra la Maestra. Tras afiliar una Satélite se muestra el login normal para escoger un usuario remoto y no se inicia sesión automáticamente como dueño/ADMIN. Si no hay Maestra, conserva la configuración manual. Para una Caja Maestra nueva, reutiliza el respaldo temporal verificado de la vista previa si existe; si no, consulta `GET /backups/latest`. Si Laravel confirma que no existe respaldo, prepara una base nueva; si hay respaldo, exige descargarlo y restaurarlo con éxito antes de continuar. Un error de red, checksum o restauración bloquea la configuración y no permite abrir una base vacía en lugar de los datos existentes. La Maestra aplica los datos de empresa/bodega con los mismos campos de Ajustes y sincroniza el ADMIN local con el correo, contraseña y PIN actuales. Antes de guardar la afiliación como activa, publica el respaldo inicial en Laravel; si la publicación falla, informa el error y no confirma la configuración. Los errores de validación regresan por campo. En ambos casos graba `novuspos-device.json` y cambia la base activa sin relanzar ni recargar Electron; en Maestra autentica al ADMIN como sesión inicial.
- El login local usa `resources/logobanner.png`, igual que el header, sin fondo adicional ni footer. La afiliación inicial usa `resources/novuspos-logo-white.png` en el panel oscuro.
- `BootstrapView` usa un contenedor de desplazamiento de viewport completo para que la configuración inicial y el botón de continuar sigan accesibles en pantallas bajas; `CompanyFields` no agrega un scroll anidado.
- `bootstrap:activate` vuelve a consultar Laravel (internet obligatorio), compara la key y guarda el nuevo `expiresAt`. Sin internet solo se permite continuar si ya hubo una verificación previa y la fecha local no venció. Una respuesta de rechazo de Laravel (por ejemplo, token inválido o suscripción inactiva) bloquea aunque la fecha local todavía no haya vencido. La puerta de acceso revalida la licencia cada minuto, al volver a enfocar la app y al recuperar visibilidad; además, los handlers IPC del proceso principal rechazan las operaciones de negocio mientras la licencia esté vencida, inactiva o sin validar. En ese estado quedan disponibles la consulta, activación, cierre de cuenta afiliada y controles de ventana; el setup inicial solo se habilita cuando no existe una cuenta afiliada. Los errores al consultar la cuenta bloquean el POS y ofrecen reintentar.
- **KEY provisional por pago pendiente:** Laravel emite la KEY al guardar un pago en `pending_review` y la entrega al titular en el overview de cuenta y panel. El arranque de escritorio precarga esa KEY y vuelve a consultar el estado online al configurar/reactivar antes de aceptarla. El escritorio acepta el estado pendiente sin fecha de vencimiento únicamente cuando acaba de validarlo online; una desconexión bloquea la operación y la revalidación periódica vuelve a consultar el estado. Si el administrador rechaza el pago, Laravel deja de entregar la KEY y el guard IPC bloquea el POS; si lo aprueba, rota la KEY y establece la fecha normal de vencimiento.
- El token Bearer se persiste en `novuspos-device.json` por cuenta (deuda de seguridad: migrar a `safeStorage`).
- En la app empaquetada, el cierre normal de sesión solo limpia la sesión del operador; conserva afiliación, SQLite y configuración empresarial. Al siguiente arranque se muestra el login local y no se vuelve a solicitar la afiliación. Cada ejecución no empaquetada usa un perfil temporal vacío para poder probar el flujo inicial sin tocar los datos instalados.
- **Presencia (`DesktopPresenceService`):** el intervalo vive fuera del composition root para no duplicarse cuando se reconstruyen los IPC al cambiar de cuenta; el heartbeat solo se habilita tras validar la suscripción. Un HTTP 401 pausa los intentos para ese token hasta que se vincule otro, evitando errores repetidos con sesiones remotas revocadas. Cada latido incluye hostname, SO/versión, arquitectura, CPU y núcleos, RAM total, versión y canal de la app, idioma, zona horaria y sucursal/caja. La IP pública y la geolocalización (país/región/ciudad/ISP vía `ipwho.is`, caché 12 h) las resuelve Laravel; las IP privadas/loopback se muestran como «Red local» sin llamadas externas. Los fallos de red solo se registran en consola con enfriamiento de 5 minutos.

---

## 3. Mapa de Archivos del Módulo

```text
novus-post/src/
├── main/
│   ├── domain/auth/
│   │   ├── auth.service.ts                  # Login local-first + bootstrap ADMIN + sesión
│   │   └── user.entity.ts                   # Entidad User y roles
│   ├── domain/users/
│   │   └── user.service.ts                  # RBAC: solo sesión ADMIN gestiona usuarios
│   ├── domain/bootstrap/
│   │   └── bootstrap.service.ts             # Sesión de arranque: cuenta, licencia y SQLite
│   ├── domain/presence/
│   │   └── desktop-presence.service.ts      # Heartbeat, datos del equipo y desconexión
│   ├── ports/
│   │   ├── user.repository.ts               # Puerto UserRepository (SQLite local)
│   │   ├── remote-auth.port.ts              # Puerto RemoteAuthPort (API Laravel)
│   │   ├── device-account.repository.ts    # Configuración persistida de la cuenta afiliada
│   │   ├── cloud-account.port.ts           # Login/licencia/respaldo remotos
│   │   ├── desktop-presence.port.ts        # Contrato de presencia (heartbeat/disconnect)
│   │   ├── account-database.port.ts        # Aislamiento de SQLite por cuenta
│   │   └── bootstrap-environment.port.ts  # Reinicio Electron y respaldo local
│   ├── adapters/
│   │   ├── remote/
│   │   │   ├── laravel-auth.adapter.ts      # Cliente HTTP nativo contra endpoints de Laravel
│   │   │   ├── laravel-cloud-account.adapter.ts  # Arranque/login/licencia/backup (respuesta plana)
│   │   │   └── laravel-desktop-presence.adapter.ts  # Heartbeat/desconexión del equipo
│   │   ├── persistence/device-account.json.ts   # novuspos-device.json (cuenta + licencia)
│   │   ├── system/bootstrap-environment.adapter.ts
│   │   └── persistence/sqlite/
│   │       ├── users.sqlite.ts              # Consultas preparadas, incluye findByUsername/Email
│   │       ├── account-database.ts          # userData/accounts/<id>/novuspos.sqlite
│   │       └── migrations/
│   │           ├── 004_users.ts             # Tabla 'users' con cajero inicial sembrado
│   │           └── 007_user_permissions.ts  # Columna JSON 'permissions' + presets
│   └── ipc/
│       ├── auth.ipc.ts                      # Handlers 'auth:*'
│       ├── users.ipc.ts                     # Handlers 'users:*' (delegados a UserService)
│       └── index.ts                         # DI: LaravelAuthAdapter → AuthService → UserService
│
├── preload/
│   └── index.ts                             # Expone api.auth.* y api.users.* al renderer
│
├── shared/
│   ├── config/
│   │   └── api.config.ts                    # URL base y endpoints de Laravel
│   └── contracts/
│       ├── auth.contract.ts                 # User, LoginInput, PinLoginInput, AuthResponse
│       ├── user.contract.ts                 # PermissionKey, presets por rol, UsersApi
│       ├── bootstrap.contract.ts            # Estados y entradas de bootstrap:*
│       └── api.contract.ts                  # Canales IPC_CHANNELS.auth / .users / .bootstrap
│
└── renderer/src/
    ├── shared/lib/permissions.ts            # getUserPermissions / canAccessTab / canManageUsers
    ├── shared/hooks/useToast.ts             # Estado de alertas efímeras (toast global)
    ├── shared/ui/ToastAlert.tsx             # Alerta animada presentacional (sin IPC)
    ├── features/auth/
    │   ├── api/auth.api.ts                  # Wrapper de window.api.auth con fallbacks
    │   ├── hooks/useAuth.ts                 # Estado de sesión (<= 200 líneas)
    │   ├── components/                      # AuthHeader, AuthFooter, LoginForm, QuickPinModal, OTP...
    │   │   └── OperatorSwitchModal.tsx      # Candado LOCK del header: PIN real + cambio de operador
    │   └── LoginView.tsx                    # Orquestador del flujo de pantallas Auth (+ cerrar cuenta)
    └── features/bootstrap/
        ├── BootstrapGate.tsx                # Bloquea la app hasta configurar/activar la cuenta
        ├── BootstrapView.tsx                # Login landing + empresa/bodega + activation key
        ├── ActivationGateView.tsx           # Pantalla bloqueante de reactivación
        └── hooks/useBootstrapState.ts       # Estado de arranque y licencia local
```

---

## 4. Catálogo de Endpoints de Laravel API

| Método | Endpoint                             | Descripción                                                                      | Payload Enviado                                                                                                                                                              |
| :----: | :----------------------------------- | :------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/api/v1/auth/login`                 | Login con credenciales principales (**solo bootstrap**)                          | `{ email, password, station, device_name }`                                                                                                                                  |
| `POST` | `/api/v1/auth/pin-login`             | Login PIN remoto (no se usa en el login diario del escritorio)                   | `{ pin, station, device_name }`                                                                                                                                              |
| `POST` | `/api/v1/auth/logout`                | Revocación de Bearer Token (Sanctum)                                             | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `GET`  | `/api/v1/auth/me`                    | Obtiene el perfil y licencia del usuario                                         | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `POST` | `/api/v1/auth/forgot-password`       | Envía OTP de 6 dígitos al correo solicitado por el escritorio                    | `{ email }` + header `X-Client-Platform: NovusPOS-Desktop`; permite correos de operadores locales no registrados en Laravel                                                  |
| `POST` | `/api/v1/auth/verify-otp`            | Valida OTP de escritorio, con vencimiento y límite de solicitudes                | `{ email, code }` + el mismo header                                                                                                                                          |
| `POST` | `/api/v1/auth/consume-otp`           | Consume el OTP una sola vez sin modificar usuarios ni sesiones web               | `{ email, code }` + el mismo header                                                                                                                                          |
| `POST` | `/api/v1/auth/reset-password`        | Restablece contraseña web mediante token de Laravel                              | `{ email, token, password, password_confirmation }`; el enlace de recuperación apunta a `FRONTEND_URL/auth/restablecer`, expira en 15 minutos y no acepta OTP del escritorio |
| `GET`  | `/api/v1/panel/overview`             | Licencia real: `activationKey`, `dueAt`, `subscriptionStatus`                    | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `GET`  | `/api/v1/backups/latest`             | Último respaldo de la cuenta                                                     | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `POST` | `/api/v1/backups`                    | Sube SQLite al cerrar la cuenta                                                  | `multipart/form-data`: `database`, `created_at`, `sha256`, `source`                                                                                                          |
| `GET`  | `/api/v1/panel/desktop-device`       | Presencia y datos del equipo vinculado                                           | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `GET`  | `/api/v1/panel/desktop-devices/lan`  | IP privadas de escritorios activos de la misma cuenta para descubrir Maestra LAN | Header `Authorization: Bearer <token>`                                                                                                                                       |
| `POST` | `/api/v1/desktop-devices/heartbeat`  | Latido periódico con datos del equipo                                            | `{ device_id, hostname, platform, os_name, os_version, arch, cpu_model, cpu_cores, total_memory_bytes, app_version, packaged, locale, timezone, branch, station }`           |
| `POST` | `/api/v1/desktop-devices/disconnect` | Marca el equipo como desconectado (cierre o desvinculación)                      | `{ device_id }`                                                                                                                                                              |
| `POST` | `/api/v1/support/tickets`            | Reporte de soporte desde el escritorio (`source: desktop`)                       | `{ email, topic, subject, description, source }` + Bearer del equipo                                                                                                         |

> No existe `/license/validate` en Laravel. La clave se obtiene de `/panel/overview` y se valida localmente contra ese valor; no se modifica el backend.

### Estructura real de respuesta de Laravel (JSON plano)

```json
{
  "token": "1|qX8yZ...sanctum_token",
  "user": {
    "id": "1",
    "name": "Carlos Morales",
    "email": "cajero.central@novuspos.pe",
    "organizationName": "Distribuidora Central",
    "role": "client"
  }
}
```

`GET /panel/overview` responde `{ organizationName, planName, subscriptionStatus, dueAt, activationKey, lastBackupAt }`.

> Únicamente la identidad que completa `bootstrap:configure` se materializa como **`ADMIN`** local y queda asociada a la afiliación. El login normal no crea sesiones ni usuarios desde Laravel.

---

## 5. Configuración de la API

```env
# En novus-post/.env (o variable de entorno del sistema):
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
NOVUS_API_URL=http://127.0.0.1:8000/api/v1
```

O con host virtual de Laragon / Valet:

```env
VITE_API_BASE_URL=http://novuspos-api.test/api/v1
```

`API_CONFIG.baseUrl` prioriza `NOVUS_API_URL` y cae a `VITE_API_BASE_URL`; el adaptador detecta la URL activa automáticamente.

---

## 6. Modo Fallback / Desarrollo (Offline)

- El login normal de credenciales/PIN solo usa SQLite; Laravel no puede crear sesiones en el login diario ni actuar como fallback.
- Si Laravel no está disponible, afiliación, renovación de licencia y recuperación OTP no funcionan; los operadores locales pueden iniciar sesión mientras la suscripción siga validada.
- Credenciales de demostración **solo en la SQLite global histórica** (no se siembran en cuentas nuevas):
  - **Admin:** `admin@novuspos.pe` / `Admin#2026` / PIN `9999`
  - **Cajero:** `cajero.central@novuspos.pe` / `SecurityKey#2026` / PIN `1234`
- Las cuentas nuevas creadas por `bootstrap:configure` eliminan esos operadores demo y usan el correo/PIN elegidos durante la configuración.

---

## 7. Tareas Pendientes / Deuda Técnica

- ⚠️ **Tokens persistentes:** el Bearer de Laravel vive solo en memoria del proceso `main`; falta almacenamiento seguro (`safeStorage`).
- ⚠️ **Multi-caja LAN:** la afiliación Maestra/Satélite, el login compartido y el proxy de canales de negocio están implementados. Falta certificar entre dos equipos Windows y completar la cola offline; Satélites requieren conexión LAN y no deben usar su copia local como fuente de negocio.

## 8. Estado operativo actual

- Al abrir la app, `BootstrapGate` exige primero una cuenta afiliada válida; el login local de `LoginView` solo aparece después de configurar/activar.
- El login de la Maestra compara credenciales contra SQLite local; el Satélite usa el adaptador LAN y conserva una sesión temporal por terminal. La sesión LAN expira tras 12 horas sin actividad.
- Si no se encuentra el identificador local, el adaptador Laravel puede realizar el bootstrap remoto. El PIN también resuelve primero contra los usuarios locales.
- La gestión de usuarios y la autorización por rol/permisos se documentan junto con Ajustes en [`08-SETTINGS-HARDWARE.md`](./08-SETTINGS-HARDWARE.md).
- Las contraseñas nuevas se guardan como hashes `scrypt`; contraseñas históricas en texto plano se convierten al primer inicio de sesión válido. El cambio desde Ajustes y el bootstrap remoto también guardan hashes.
- El inicio de sesión no requiere red para usuarios ya materializados localmente. La recuperación OTP de escritorio requiere Laravel y SMTP. El API usa las variables `MAIL_*` del `.env` de Laravel; `novuspos-api/.env.example` incluye el transporte SMTP listo para completar con credenciales reales del proveedor. El OTP es de un solo uso, se almacena como hash, vence según `DESKTOP_PASSWORD_RESET_CODE_EXPIRE` (10 minutos por defecto), se bloquea tras cinco intentos fallidos y limita los envíos por correo. Tras consumirlo, el escritorio actualiza solo el hash local del operador y permite entrar con la nueva contraseña; no modifica ni inicia sesión en Laravel. El flujo web conserva los enlaces de recuperación de Laravel.
- La recuperación web genera enlaces firmados por Laravel hacia `FRONTEND_URL/auth/restablecer`; el broker invalida el token tras 15 minutos. La verificación de correo conserva su URL firmada en Laravel y redirige al frontend. Ambas notificaciones y el OTP de escritorio usan plantillas HTML de marca con el logo incrustado, además de alternativa de texto plano.
- La puerta de licencia falla de forma cerrada si no puede leer el estado de cuenta, y sustituye toda la aplicación por la pantalla de reactivación cuando la suscripción vence o queda inactiva.
- Las limitaciones de almacenamiento de credenciales/token siguen pendientes; la presencia de controles UI no sustituye las guardias de autorización en main.
- **Presencia operativa:** `DesktopPresenceService` arranca tras registrar los IPC y sobrevive a los rebuilds de cuenta; `bootstrap:configure`/`bootstrap:activate` disparan un latido inmediato y `bootstrap:closeAccount` llama a `disconnect` después de publicar el respaldo. Laravel guarda un registro por `user_id + device_id` en `desktop_devices`; la barra lateral del panel muestra «Aplicación conectada» solo con latido vigente y «Aplicación desconectada» en caso contrario. Los datos técnicos del equipo quedan disponibles en la API para futuras vistas, pero no se exponen en la portada.

### 8.1 Candado de estación (LOCK) y cierre de sesión desde el header

- El botón `LOCK` del header abre `OperatorSwitchModal` (`features/auth/components/OperatorSwitchModal.tsx`), que valida el PIN con `auth:loginWithPin` (SQLite local primero) y, si es válido, cambia el operador activo en `AppContent` (`currentUser`), recalculando pestañas por RBAC sin recargar la ventana.
- El botón `Salir` ejecuta `logoutApi()` (marca `sessionAutoRestoreBlocked`), limpia carrito, ventas pausadas y estado de caja, y vuelve a `LoginView`. Durante el proceso el botón se deshabilita y muestra `Saliendo…`.
- El cierre de sesión emite una alerta animada (`shared/hooks/useToast` + `shared/ui/ToastAlert`) que se renderiza incluso sobre la pantalla de login.
- El chip de estación del header muestra el estado real del turno (`TURNO ACTIVO` / `SIN TURNO`) y navega al módulo Caja `[ALT+4]` cuando la sesión tiene permiso.

## 9. Atajos de teclado

|  Atajo  | Acción                                                         |
| :-----: | :------------------------------------------------------------- |
| `[F1]`  | Abrir recuperación de acceso desde el formulario de login      |
| `[F10]` | Abrir el acceso rápido por PIN desde el formulario de login    |
| `[F2]`  | Enfocar el primer campo del código OTP durante la recuperación |

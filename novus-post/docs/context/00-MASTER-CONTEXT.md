# 🌐 NOVUSPOS — 00. MASTER CONTEXT & ARCHITECTURAL STANDARDS

> **Propósito para IAs y Desarrolladores:** Este es el contexto maestro obligatorio de NovusPOS. Define los estándares globales de ingeniería, patrones de diseño, restricciones inviolables de código y el mapa de módulos del sistema. **Cualquier IA debe leer este archivo antes de comenzar cualquier tarea** y luego cargar ÚNICAMENTE el archivo de contexto modular correspondiente a la feature requerida para optimizar el consumo de tokens.

---

## 1. Visión y Ficha Técnica del Proyecto

- **Nombre:** NovusPOS
- **Tipo:** Sistema nativo de Punto de Venta (POS), Facturación rápida, Control de Inventarios, Auditoría Kardex inmutable y Administración de Caja para Windows.
- **Filosofía Operativa:** la Caja Maestra monopuesto conserva el flujo local-first con SQLite (`better-sqlite3`). Las Terminales Satélite ejecutan en línea contra la Maestra por LAN; la cola offline aún no está implementada, por lo que una caída de red impide operar desde ellas.
- **Diseño Visual:** **Windows 11 Fluent Design / WinUI 3 ("Fluent POS Engine")**:
  - Paleta: Fondo `#F3F3F3`, Acento primario Windows Blue `#0067C0`, Éxito / Cobro `#107C41`, Error / Merma `#C42B1C`, Texto principal `#1B1B1B`, Subtexto `#5C5C5C`.
  - Tipografía: Monospace tabular para números (`JetBrains Mono` / monospace), sans-serif nativa para UI (`Segoe UI` / `Hanken Grotesk`).
  - Densidad: Tablas densas de 40px por fila, bordes sutiles `#E5E5E5`, sombras suaves WinUI 3 y soporte de desenfoque acrílico (`backdrop-blur`).

---

## 2. Stack Tecnológico Estándar

| Capa                      | Tecnologías                                                                  |
| :------------------------ | :--------------------------------------------------------------------------- |
| **Shell Nativo**          | Electron + `@electron-toolkit/preload` + `electron-vite`                     |
| **Frontend UI**           | React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons                   |
| **Persistencia Local**    | SQLite nativo mediante `better-sqlite3` + sistema de migraciones versionadas |
| **Arquitectura Backend**  | Hexagonal (Puertos y Adaptadores) + Domain-Driven Design (DDD)               |
| **Arquitectura Frontend** | Feature-Sliced Design (FSD)                                                  |
| **Contratos Compartidos** | TypeScript Interfaces & DTOs en `@shared/contracts`                          |

---

## 3. Principios y Reglas Inviolables de Código

Cualquier cambio propuesto por una IA o desarrollador DEBE cumplir estrictamente con:

1. **Límites Físicos de Archivos**:
   - ⚠️ Componentes UI: **Máximo 300 líneas**. Si crece, dividir inmediatamente en subcomponentes modulares.
   - ⚠️ Custom Hooks: **Máximo 200 líneas**.
2. **Límites de Importación (Aislamiento FSD estricto)**:
   - ❌ `features/moduloA` **NUNCA** debe importar de `features/moduloB`.
   - ✅ Si dos o más módulos comparten un componente, hook o función, **debe subirse a `src/renderer/src/shared/`**.
   - ❌ `src/renderer/src/shared/ui/` no debe contener llamadas IPC ni lógica de negocio backend.
   - ❌ `src/main/domain/` es lógica pura en TypeScript: **NO debe importar Electron ni SQLite (`better-sqlite3`)**.
3. **Comunicación Segura Main <-> Renderer**:
   - ❌ **Prohibido** usar `remote`, Node APIs directas o `eval` en renderer.
   - ✅ Toda llamada a backend se realiza exclusivamente mediante `window.api.<dominio>.<metodo>()` expuesto por `contextBridge` en `src/preload/index.ts`.
4. **Integridad de Datos**:
   - ✅ **Soft Delete Obligatorio**: Los productos y registros clave NUNCA se eliminan con `DELETE FROM`. Se actualizan a `deleted = 1` y `active = 0` para preservar la integridad de ventas previas y trazabilidad contable en Kardex.
5. **Assets Nativos**:
   - ✅ Los recursos de marca (logos e iconos de app) viven en `novus-post/resources/` y se importan con el alias `@resources/*` (configurado en `electron.vite.config.ts` y `tsconfig.web.json`). `logobanner.png` identifica el header y el login local; `novuspos-logo-white.png` se usa en la afiliación inicial sobre fondo oscuro.
   - ✅ El shell (`app/DashboardLayout.tsx`) usa `resources/logobanner.png` como identidad visual del header; no debe duplicarse el nombre ni la versión en texto.
6. **Feedback UI Global**:
   - ✅ Las alertas efímeras usan `shared/hooks/useToast` + `shared/ui/ToastAlert` (animación Fluent + barra de progreso). `shared/ui` permanece presentacional: sin IPC ni lógica de negocio.
   - ✅ Los campos monetarios compartidos muestran montos redondeados a dos decimales (`CurrencyInput` / `MoneyInput`); cantidades, tasas y porcentajes conservan su precisión propia.
7. **Shell y Controles de Ventana**:
   - ✅ El header del dashboard (`app/DashboardLayout.tsx`) concentra identidad (logo), estado del turno, candado de operador (PIN real vía `auth:loginWithPin`) y cierre de sesión.
   - ✅ La ventana principal se maximiza al iniciar y conserva un tamaño mínimo de 960 × 600 para permitir restaurarla sin perder la disposición del POS.
   - ✅ La ventana principal usa marco personalizado sin controles nativos; login y dashboard exponen minimizar, maximizar/restaurar y cerrar mediante IPC seguro.
   - ✅ El footer muestra únicamente estado operativo para el usuario, fecha y enlace al formulario de reportes; no expone detalles de infraestructura, almacenamiento ni hardware.
   - ✅ Los reportes se envían solo con internet por `POST /api/v1/support/tickets` con el **Bearer token de la cuenta afiliada** (`novuspos-device.json`), sin cola local. El escritorio transmite categoría, asunto, descripción y el correo de la cuenta afiliada, con `source: 'desktop'`; la imagen opcional se valida como JPEG/PNG/WebP (máximo 5 MB) y se almacena privada en Laravel. El ticket se devuelve como `{ id, reference, message }` con HTTP 201. Las categorías se traducen a los temas del API (`ventas`, `inventario`, `caja`, `clientes`, `reportes`, `ajustes`, `otro`). El reporte aparece de inmediato en **Panel maestro → Reportes** con el chip _Desde el escritorio_ y suma a las tarjetas globales `desktop`; solo el Superadmin puede ver la imagen adjunta.
   - ✅ Los controles minimizar/maximizar/cerrar del header de login usan `window.api.appWindow.*`, respaldado por `main/ipc/window.ipc.ts` (`appWindow:*`). Nunca se accede a `BrowserWindow` desde el renderer.

### 3.1 Entorno de desarrollo y caché de Chromium

- Las ejecuciones no empaquetadas usan un `userData` temporal por lanzamiento; el instalador conserva `%APPDATA%\novus-post` para mantener afiliación y SQLite entre reinicios.
- En `main/index.ts`, cuando `is.dev` es verdadero, se ejecuta `app.commandLine.appendSwitch('disable-http-cache')` y se elimina `<userData>/Cache` antes de crear la ventana.
- Motivo: el backend `blockfile` de Chromium puede corromperse con el HMR de Vite o tras cierres forzados, llenando la consola de `Failing CreateMapBlock` / `Failed to save user data` / `Create entry failed` para URLs de `http://localhost:5173`. No afecta a la base de datos SQLite.
- En producción (app empaquetada, `file://`) se mantiene la caché en disco normal. Si en un equipo de desarrollo vuelven a aparecer esos mensajes, cerrar la app y borrar `%APPDATA%\novus-post\Cache` antes de reabrirla.
- **Actualizaciones Windows:** la aplicación empaquetada consulta Laravel al iniciar y cada hora; solo ofrece la actualización, no descarga en segundo plano. «Actualizar ahora» descarga el instalador publicado, valida el SHA-512 del manifiesto y reinicia para instalar. La descarga conserva el token Bearer afiliado y la configuración NSIS mantiene intactos `%APPDATA%\novus-post` y la SQLite. Para publicar, la versión SemVer del instalador en Panel maestro → Landing debe coincidir con `package.json`; el primer build con updater es `1.0.1`.

---

## 4. Estructura Canónica de Directorios

```text
novus-post/src/
├── main/                                    # Proceso Node/Electron (Hexagonal + DDD)
│   ├── index.ts                             # Bootstrap del proceso y BrowserWindow
│   ├── ipc/                                 # Handlers IPC registrados (1 archivo por dominio)
│   │   ├── auth.ipc.ts
│   │   ├── products.ipc.ts
│   │   ├── inventory.ipc.ts
│   │   ├── window.ipc.ts                    # appWindow:minimize / toggleMaximize / close
│   │   └── index.ts                         # Registro centralizado de handlers
│   ├── domain/                              # Entidades, Value Objects y Servicios Puros
│   │   ├── auth/                            # Lógica de login, hash, tokens
│   │   ├── products/                        # Reglas de negocio de catálogo
│   │   ├── inventory/                       # Reglas de ajuste y kardex
│   │   └── shared/                          # Entidades base, Result<T>, Money
│   ├── ports/                               # Interfaces de repositorios y servicios externos
│   └── adapters/                            # Implementaciones de infraestructura
│       ├── persistence/sqlite/              # SQLite database, queries y migraciones
│       │   ├── migrations/                  # 001_initial.ts, 002_..., etc.
│       │   └── users.sqlite.ts, products.sqlite.ts, etc.
│       └── hardware/                        # Integraciones de impresión de etiquetas
│
├── preload/
│   └── index.ts                             # Exposición segura contextBridge (window.api.*)
│
├── shared/
│   └── contracts/                           # Interfaces DTOs, canales IPC tipados
│       ├── auth.contract.ts
│       ├── products.contract.ts
│       └── api.contract.ts
│
└── renderer/src/                            # Frontend React 19 (Feature-Sliced Design)
    ├── app/                                 # Shell global, App.tsx, DashboardLayout
    ├── features/                            # Módulos autónomos
    │   ├── auth/                            # LoginView, ResetPassword, QuickPin
    │   ├── pos/                             # Terminal de ventas, Carrito, Cobro
    │   ├── inventory/                       # Tabla densa, Modales de stock, Barcode
    │   ├── kardex/                          # Auditoría inmutable de movimientos
    │   ├── cash-shift/                      # Corte Z, control de caja y turnos
    │   ├── customers/                       # Créditos, cuentas por cobrar, abonos
    │   ├── reports/                         # KPIs, analítica, gráficos SVG
    │   └── settings/                        # Ajustes, RBAC y respaldos
    └── shared/                              # UI Reutilizable, Hooks, Utilidades
        ├── ui/                              # Button, Modal, DataTable, Input
        ├── hooks/                           # Hooks compartidos
        ├── icons/                           # Icons.tsx (Lucide-react)
        └── lib/                             # money.ts, dates.ts, validations.ts
```

---

## 5. Índice de Contextos Modulares (Ahorro de Tokens)

Para trabajar de manera eficiente sin saturar la ventana de contexto de la IA, cada módulo del sistema está documentado en su archivo independiente. **Carga solo el archivo necesario para tu tarea:**

| Código | Archivo de Contexto                                      | Descripción del Módulo                                                                    |          Atajo Principal          |
| :----: | :------------------------------------------------------- | :---------------------------------------------------------------------------------------- | :-------------------------------: |
| **01** | [`01-AUTH-SESSION.md`](./01-AUTH-SESSION.md)             | Login empresarial, PIN rápido, OTP recovery, reset password, RBAC                         |     `[F10]` / `[F1]` / `[F2]`     |
| **02** | [`02-POS-SALES.md`](./02-POS-SALES.md)                   | Terminal de ventas, carrito reactivo, cobro normal/rápido/mixto, ticket 80mm              |  `[ALT+1]` / `[F12]` / `[ALT+Q]`  |
| **03** | [`03-INVENTORY-PRODUCTS.md`](./03-INVENTORY-PRODUCTS.md) | Catálogo, CRUD, ajustes, Excel/CSV y etiquetas de código de barras con PDF                | `[ALT+2]` / `[ALT+N]` / `[ALT+B]` |
| **04** | [`04-KARDEX-AUDIT.md`](./04-KARDEX-AUDIT.md)             | Trazabilidad inmutable de existencias, motivos de ajuste, auditoría contable              |             `[ALT+3]`             |
| **05** | [`05-CASH-SHIFT.md`](./05-CASH-SHIFT.md)                 | Arqueo Z, fondo inicial, balance físico vs esperado, gastos y abonos                      |       `[ALT+4]` / `[ALT+G]`       |
| **06** | [`06-CUSTOMERS-CREDIT.md`](./06-CUSTOMERS-CREDIT.md)     | Cuentas por cobrar, estados de deuda, abonos automáticos a gaveta                         |       `[ALT+5]` / `[ALT+C]`       |
| **07** | [`07-REPORTS-ANALYTICS.md`](./07-REPORTS-ANALYTICS.md)   | Métricas gerenciales, KPIs de rentabilidad, ranking top ventas, gráficos SVG              |             `[ALT+6]`             |
| **08** | [`08-SETTINGS-HARDWARE.md`](./08-SETTINGS-HARDWARE.md)   | Ajustes, impresión de etiquetas, backup SQLite y permisos                                |       `[ALT+7]` / `[ALT+U]`       |
| **09** | [`09-LANDING-WEB.md`](./09-LANDING-WEB.md)               | Landing page oficial en `novuspos-front`: React 19, Tailwind v4, componentes desde Stitch |             sitio web             |

En el dashboard autenticado, `ALT+1` a `ALT+7` navegan a las pestañas en el orden de la tabla y solo funcionan para módulos autorizados. Se ignoran al escribir en campos o mientras haya un modal abierto. Los atajos propios de cada módulo se describen en su contexto.

### Estado operativo conocido de los módulos

Este resumen distingue integración persistida de prototipos visuales; no sustituye el contexto específico de cada módulo.

| Módulo            | Funcionamiento actual y límites relevantes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| :---------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **01 Auth**       | Login local-first; el primer arranque afilia la cuenta y autentica al ADMIN sin segundo login. OTP Desktop se verifica por Laravel/SMTP; la licencia bloquea el POS al vencer o si no se puede verificar el estado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **02 POS**        | Ventas y pausas persisten con moneda operativa (VES/USD/EUR); la conversión VES es informativa solo para USD/EUR. El cobro actualiza stock, Kardex, crédito y caja transaccionalmente; impresión física pendiente.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **03 Inventario** | Catálogo SQLite paginado con categorías, variantes, impuestos, combos y lotes FEFO; cuatro tipos operativos protegidos y tipos personalizados simples con stock; acciones sensibles requieren permisos backend. Precios/costos/tarifas muestran moneda operativa y se convierten al cambiarla; snapshots Kardex conservan moneda de origen.                                                                                                                                                                                                                                                                                                                                                                         |
| **04 Kardex**     | Historial SQLite filtrado y paginado, exportación XLSX/PDF con datos persistidos y snapshots inmutables de valoración/moneda de origen; exporta todos los resultados filtrados.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **05 Caja**       | Turnos guardan snapshot de moneda y nombre asignado a cada cajero; ventas, movimientos y abonos se muestran asociados a su caja. Administración monitorea cajeros activos y turnos abiertos, y devuelve tickets de turnos abiertos; el historial separa monedas y las devoluciones actualizan stock, Kardex y crédito.                                                                                                                                                                                                                                                                                                                                                                                              |
| **06 Clientes**   | Directorio SQLite con vistas de activos/desactivados; límites y deudas pendientes usan moneda operativa, mientras pagos históricos se presentan por su moneda de origen. El POS crea deudas dentro de su transacción. Los abonos se calculan en centavos enteros contra los saldos reales de deudas y sincronizan `current_debt`.                                                                                                                                                                                                                                                                                                                                                                                   |
| **07 Reportes**   | KPIs y rankings normalizan ventas/devoluciones históricas a la moneda operativa con tasas BCV USD/EUR; en VES solo se muestra la tasa USD/VES, sin conversión de montos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **08 Ajustes**    | Usuarios CASHIER requieren un nombre de caja administrable y persistido. Los tipos de producto base están protegidos y las clasificaciones personalizadas se fuerzan a simples con stock. La moneda VES/USD/EUR se cambia con tasas BCV en transacción: convierte precios/costos y saldos de clientes no eliminados, deudas pendientes y ventas pausadas; conserva snapshots históricos y bloquea cambios con cajas abiertas (informando cuáles). La tasa BCV se consulta por HTTPS a DolarApi con respaldo y solo se considera desactualizada después de 7 días. Los respaldos manuales y los de cierre/arranque se suben a la API con el token de la cuenta afiliada y se restauran al configurar en otro equipo. |

---

## 7. Arquitectura Maestro-Satélite y hoja de ruta offline

> **Directriz Estratégica Obligatoria:** Todo el desarrollo presente debe tener en cuenta que el sistema evolucionará de monopuesto local a sincronización multi-caja en red WiFi/LAN local sin requerir internet obligatorio ni servidores externos en la nube.

```text
┌─────────────────────────────────────────────────────────────┐
│                    RED LOCAL WIFI / LAN                     │
├──────────────────────────────┬──────────────────────────────┤
│  CAJA 1: MAESTRA / SERVIDOR   │  CAJAS 2..N: TERMINALES SATÉLITE
│  - SQLite (Base de datos WAL)│  - UI idéntica (React 19)    │
│  - Microservicio LAN embebido│  - Conexión LAN HTTP/WS      │
│  - Cobro, inventario y turno │  - Sincronización en vivo    │
└──────────────────────────────┴──────────────────────────────┘
```

1. **Maestra monopuesto:** la PC Maestra conserva la única SQLite autoritativa (`better-sqlite3`, WAL) y puede operar localmente.
2. **Fase LAN en curso:** el arranque permite afiliar la Maestra y cada Satélite a la misma cuenta. El servidor escucha RPC cifrado en TCP `3001` y descubrimiento UDP `3002`; el Satélite reenvía operaciones de negocio permitidas, incluyendo login de cajeros, a la Maestra. Las solicitudes se autorizan con la sesión del cajero en contexto aislado y la Maestra valida stock y transacciones en su SQLite. Se requiere permitir NovusPOS en el firewall de Windows para redes privadas.
3. **Límites actuales:** no se replica SQLite ni se hace backup desde una terminal Satélite; el mantenimiento/restauración de base de datos y recuperación OTP se reservan a la Maestra. No existe cola de ventas offline: si se pierde LAN, la operación del Satélite falla explícitamente. Esta fase requiere prueba entre equipos Windows reales antes de considerarse certificada.
4. **Siguiente fase:** cola local persistente de ventas y bandeja administrativa de revisión de conflictos al reconectar. No debe reintentarse una venta como exitosa sin confirmación/idempotencia de la Maestra.

---

## 8. Protocolo Obligatorio para IAs: Ciclo de Actualización

Cada vez que una IA o programador agregue, modifique o refactorice código en un módulo:

1. **Identificar el módulo afectado** en el índice modular.
2. **Implementar los cambios** respetando las reglas de tamaño (UI $\le 300$, Hooks $\le 200$) y aislamiento FSD.
3. **Actualizar el archivo de contexto del módulo correspondiente** (ej. actualizar el estado actual, nuevas props, canales IPC añadidos o tareas completadas).
4. **Verificar la compilación TypeScript** ejecutando `npx tsc --noEmit`.

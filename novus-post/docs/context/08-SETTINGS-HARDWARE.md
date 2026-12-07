# ⚙️ MÓDULO 08 — AJUSTES, HARDWARE Y ADMINISTRACIÓN DE BASE DE DATOS

> **Contexto Modular:** Este documento contiene los ajustes operativos, seguridad granular RBAC, impresión de etiquetas y respaldos SQLite de NovusPOS.
> **Contexto Maestro:** Ver [`00-MASTER-CONTEXT.md`](./00-MASTER-CONTEXT.md) para estándares globales.

---

## 1. Responsabilidad del Módulo

El módulo de Ajustes centraliza los parámetros críticos del sistema:

- **Usuarios, Roles y Permisos (RBAC persistido en SQLite):**
  - Submódulo real (no demostrativo) para alta, edición, activación/desactivación y baja lógica de operadores.
  - Las claves nuevas se persisten con scrypt; las contraseñas históricas en texto plano se convierten al primer login válido. Las operaciones de alta, edición y recuperación remota escriben hashes, sin migración estructural de `users.password_hash`.
  - **Exclusivo del rol `ADMIN`**: el acceso se valida por rol en dominio (`UserService`) y se refleja en la UI (tarjeta deshabilitada, modal de "Acceso restringido" y pestaña oculta si no tiene permiso de `settings`).
  - **Permisos de módulo** (controlan qué pestañas ve el operador):
    - `pos`, `inventory`, `kardex`, `cash`, `customers`, `reports`, `settings`
  - **Permisos de acción** (operaciones sensibles):
    - `CAN_CREATE_PRODUCT`, `CAN_EDIT_PRODUCT`, `CAN_DELETE_PRODUCT`,
      `CAN_MODIFY_PRICE`, `CAN_ADJUST_STOCK`, `CAN_APPLY_DISCOUNT`,
      `CAN_MANUAL_CASH_MOVEMENTS`, `CAN_OVERRIDE_NO_STOCK`, `MANAGE_USERS`.
    - `MANAGE_USERS` se muestra bloqueado y **solo lo posee el rol `ADMIN`**.
    - Las acciones de inventario se comprueban en el backend contra la sesión autenticada; ocultar botones en renderer no sustituye esta validación. `CAN_CREATE_PRODUCT` cubre altas e importación, `CAN_EDIT_PRODUCT` ficha y subrecursos, `CAN_DELETE_PRODUCT` baja/estado, `CAN_MODIFY_PRICE` precios existentes y mayoristas, y `CAN_ADJUST_STOCK` cambios de existencias/lotes.
    - Los permisos nuevos no se agregan automáticamente a matrices explícitas ya guardadas: un administrador debe asignarlos en el selector. El preset actualizado de Supervisor sí incluye creación, edición y ajuste de stock, pero no baja lógica de productos.
    - `CAN_OVERRIDE_NO_STOCK` solo permite sobreventa si el producto todavía tiene existencias; nunca permite facturar productos con stock cero.
  - **Presets por rol** (`ROLE_DEFAULT_PERMISSIONS` en `@shared/contracts`): se aplican al crear un usuario o al cambiar de rol sin enviar permisos explícitos.
  - El Administrador siempre obtiene el catálogo completo (`ADMIN_PERMISSION_KEYS`), independientemente de la matriz guardada.
  - Reglas de integridad: no puede auto-desactivarse ni auto-eliminarse, y siempre debe quedar al menos un `ADMIN` activo.
  - La "eliminación" es **soft delete** (`active = 0`): el registro permanece visible como inactivo para preservar la trazabilidad de Kardex y auditoría.
- **Identidad Comercial, Propietario y Formato de Ticket (persistido en SQLite):**
  - Tabla de fila única `business_settings` (migraciones `008_business_settings.ts` y `029_ticket_and_invoice_delivery_settings.ts`) con seed demostrativo editable para Venezuela.
  - Identidad legal: razón social, nombre comercial, tipo de identificación fiscal (`RIF` o `NONE`), número de RIF (formato SENIAT: `J-00000000-0`, prefijos J/V/E/G/P) y régimen tributario.
  - Propietario / representante legal: nombre y documento (Cédula de Identidad / RIF).
  - Contacto: correo, teléfono fijo (+58), celular / WhatsApp y sitio web.
  - Domicilio fiscal: dirección, distrito / urbanización, ciudad, estado, municipio, parroquia, país (Venezuela) y código postal.
  - Operación: moneda (`VES` Bolívar Soberano, `USD` Dólar, `EUR` Euro — catálogo extensible para agregar más monedas).
  - Logo del negocio (`logoDataUrl`, columna `logo_data` de la migración `030_business_logo.ts`):
    - Se carga desde Ajustes › Datos del Negocio como PNG o JPG; el renderer lo redimensiona a 512 px y lo guarda como data URL en SQLite (máximo 2 MB).
    - La exportación de Kardex en XLSX y PDF usa el logo del negocio cuando existe; si está vacío, la exportación conserva el logo predeterminado de NovusPOS.
    - Las facturas PDF y la cabecera de la aplicación no consumen este logo.
  - Plantilla de ticket y comprobantes de venta:
    - Textos: encabezado, pie, leyenda legal obligatoria y toggles para RIF, domicilio y cajero.
    - Formato de papel / tamaño de documento (`invoicePaperSize`):
      - `TICKET_80MM`: Ticket térmico estándar para rollos continuos de 80mm.
      - `TICKET_58MM`: Formato compacto para impresoras térmicas portátiles de 58mm.
      - `LETTER_PDF`: Factura comercial en formato Hoja Carta / A4 (PDF) con membrete, tabla de renglones y firmas de conforme; ideal para negocios sin impresora de tickets térmicos (tipo ferreterías, mayoristas y repuestos).
    - Modo de emisión al finalizar venta (`invoiceOutputMode`): `PRINT_DIRECT` abre el diálogo nativo del sistema al confirmar; el cajero puede elegir cualquier impresora instalada. `PREVIEW_AND_DOWNLOAD` abre la vista previa con opciones para imprimir o descargar el PDF.
    - Despachos digitales (Correo SMTP y WhatsApp): Desactivados temporalmente en la interfaz operativa por políticas de cuota y límites de proveedores gratuitos. La arquitectura backend e infraestructura de contratos quedan preservadas para futura reactivación.
    - Canales IPC: `settings:getBusiness`, `settings:updateBusiness`.
- **Impuestos multi-alícuota gestionados desde Ajustes:**
  - **Catálogo `taxes` (migración `015_taxes.ts`):** cada tasa guarda nombre, porcentaje (0–100), código fiscal corto opcional (`G`, `R`, `E`…), estado activo y marca de predeterminada. Semillas iniciales: `Exento` 0%, `IVA General` 16% (predeterminada), `IVA Reducido` 8% e `IVA Adicional` 31%. Se pueden crear, editar, desactivar y eliminar tasas personalizadas.
  - **Reglas del catálogo:** solo puede existir una tasa predeterminada (índice único parcial); el nombre es único sin distinguir mayúsculas; la tasa predeterminada no se puede eliminar y una tasa con productos asignados tampoco (debe reasignarse primero). El borrado es lógico (`deleted = 1`).
  - **Permisos:** lectura pública para cualquier sesión (el POS necesita las alícuotas); escritura restringida a rol `ADMIN` validada en `TaxService` además de la UI.
  - **Interruptor global:** `taxEnabled` (aplicar impuesto en ventas) y `pricesIncludeTax` (los precios de venta ya incluyen impuesto). `taxName`/`taxRate` se mantienen como respaldo histórico y se sincronizan con la tasa predeterminada al guardar.
  - La matemática fiscal es única y compartida (`src/shared/lib/tax.ts`): el POS muestra el desglose por tasa y el backend recalcula la venta antes de persistirla; el desglose se guarda en `sale_taxes`.
  - Modo "impuesto incluido": el impuesto se desagrega del precio sin sumarse al total; en caso contrario se suma al subtotal.
- **Catálogos de producto (marcas, proveedores y tipos):**
  - Escrituras validadas como `ADMIN` en sus servicios de dominio, además de los controles visuales del renderer.
  - Los cuatro tipos base sembrados son operativos y protegidos por ID: no se pueden renombrar, desactivar ni eliminar. La migración 028 los restaura y fija sus nombres, `kind`, `track_stock` y estado activo sin cambiar referencias de productos.
  - Las clasificaciones adicionales no definen comportamiento: `ProductTypeService` fuerza `kind: 'simple'` y `trackStock: true` al crearlas o editarlas. La migración 028 normaliza también los tipos personalizados anteriores.
  - Los tipos personalizados muestran el conteo real de productos referenciados. No se permite su baja lógica mientras haya referencias, incluidas las de productos inactivos o dados de baja; primero se debe reasignar el tipo de esos productos.
  - Las reglas se validan en `ProductTypeService` y la UI bloquea las acciones de los cuatro tipos base; la capa de dominio también rechaza los intentos directos por IPC.
- **Venta por peso o volumen:** la cantidad de productos por kilogramo o litro se ingresa manualmente en el POS y admite hasta tres decimales. Este módulo no ofrece lectura de peso desde periféricos.
- **Impresoras Térmicas y Periféricos:**
  - La impresión de etiquetas de productos usa el adaptador `main/adapters/hardware/barcode-label-printer.ts`: genera SVG con `bwip-js`, enumera las impresoras instaladas mediante `WebContents.getPrintersAsync()` y permite volver a detectarlas desde el selector. Si Windows no devuelve impresoras, la UI informa el problema, indica instalar/conectar el driver y conserva el diálogo nativo como alternativa. La selección directa envía la impresión al driver instalado con el tamaño configurado. El flujo permite guardar PDF con el mismo formato de etiqueta. En Satélites, los datos de producto/código se resuelven desde la Maestra (`productBarcodes:resolveLabel`) y la impresión/descarga ocurre en el equipo local. Los canales IPC son `productBarcodes:previewLabel`, `productBarcodes:listPrinters`, `productBarcodes:printLabels` y `productBarcodes:downloadLabelsPdf`. La impresión física requiere validación con el controlador, papel y equipo reales.
  - Los comprobantes PDF A4/80mm/58mm se generan con el ancho configurado y se envían al diálogo de impresión del sistema; la lista de impresoras y las capacidades disponibles dependen del controlador de Windows. La configuración/impresión ESC/POS, corte automático y pulso de gaveta todavía no están conectados a un adaptador de hardware. Sin una impresora física no se pueden certificar márgenes, escala, avance ni corte del papel.
- **Mantenimiento y Respaldo de Base de Datos SQLite (operativo para ADMIN):**
  - Estado de integridad (`PRAGMA integrity_check`), tamaño (base + WAL), páginas reutilizables, versión de esquema, conteos de productos/facturas/clientes y fecha de último respaldo.
  - Copia consistente mediante `better-sqlite3.backup()` en `userData/backups`, validada abriendo el respaldo, revisando integridad/esquema y calculando SHA-256. El historial presenta los últimos 20 archivos.
  - El administrador puede exportar la copia más reciente con un diálogo nativo de guardado. Antes de copiarla se vuelve a validar integridad y esquema; el renderer nunca recibe la ruta interna del respaldo.
  - La optimización crea primero un respaldo de seguridad, ejecuta checkpoint WAL, `PRAGMA optimize` y `VACUUM`.
  - La restauración selecciona un archivo `.sqlite`, `.sqlite3` o `.db`; valida integridad, tablas y versión compatible, crea un respaldo preventivo, reemplaza la base activa y reinicia NovusPOS.
  - Las operaciones están validadas por rol `ADMIN` en `DatabaseMaintenanceService` además de ocultar/deshabilitar la tarjeta en la interfaz.
  - El envío a Laravel usa `POST /api/v1/backups` con el **token Bearer de la cuenta afiliada** (guardado en `novuspos-device.json`), inyectado por el composition root al reconstruir IPC. No depende de `NOVUS_BACKUP_API_URL` ni de la sesión local por PIN: así cualquier respaldo manual de Ajustes queda asociado al `user_id` correcto en la API. Si no hay cuenta afiliada, el respaldo local se conserva y el modal lo informa.
  - El cierre de cuenta (`bootstrap:closeAccount`) genera la copia en `userData/accounts/<accountId>/backups`, la sube con el token de esa cuenta y cambia la base activa sin relanzar; si falla la subida, la copia local se conserva.
  - `GET /api/v1/backups/latest` y `GET /api/v1/backups/download` permiten recuperar la copia vigente al configurar NovusPOS en otro equipo: `bootstrap:configure` la descarga, valida el SHA-256 informado por la API y la restaura en la SQLite nueva antes de habilitar el login local. En Ajustes, «Recuperar copia de la cuenta» (`database:downloadCloudBackup`) pide confirmación nativa antes de reemplazar los datos y recarga la ventana solo si se confirma.
  - **Privacidad de la interfaz:** la UI usa textos orientados al negocio, sin mostrar proveedores, endpoints, tokens ni rutas internas. Sí informa con claridad cuándo una copia se guarda en la cuenta y cuándo se necesita conexión a Internet. El IPC transmite resúmenes sin nombres de archivo, extensiones, rutas, motor, esquema, conteos, tamaños ni detalles técnicos.
- **Registro en el portal:** el sitio web (`novuspos-front`) expone `/panel/respaldos` como una sola tarjeta con la copia más reciente de la cuenta, sin historial, verificación, descarga ni alta manual. Su contrato (`GET /backups/latest`, `GET /backups/download` y `POST /backups` como upsert multipart con `database`, `created_at`, `sha256` y `source`) es compatible con el adaptador Laravel del escritorio; `latest` incluye `sha256` para verificar la integridad al descargar. El portal sigue sin ofrecer descarga ni alta manual, pero el escritorio usa esos endpoints para restaurar la cuenta en otro equipo; ver contexto 09 §5.16. El portal usa la misma fuente pública de DolarApi (`ve.dolarapi.com/v1/dolares/oficial`) para mostrar la tasa BCV real en el modal de pago, con opción de cambiar a un endpoint de Laravel mediante `VITE_EXCHANGE_RATE_API_URL`; ver contexto 09 §5.19.

---

## 2. Flujo del Submódulo de Usuarios (Renderer → IPC → SQLite)

```text
SettingsGrid (ALT+7)
  └─ [ALT+U] / botón "Gestionar Usuarios"  (solo si currentUser.role === 'ADMIN')
       └─ UserManagerModal
            ├─ búsqueda por nombre/usuario/correo + filtro por rol + recarga
            ├─ UserTable (editar / activar-desactivar / eliminar soft delete)
            └─ UserFormModal
                 ├─ credenciales: nombre, usuario, correo, contraseña, PIN 4 dígitos
                 ├─ CASHIER: nombre de caja obligatorio (persistido en `users.station`)
                 ├─ selector de rol (preset automático de permisos)
                 └─ UserPermissionsPicker (módulos + acciones críticas)

useUsers(enabled)  →  users.api.ts  →  window.api.users.*  →  IPC  →  UserService  →  SqliteUserRepository
                                                                   (guardia ADMIN)     (tabla users)
```

### Canales IPC (`IPC_CHANNELS.users`)

| Canal                | Acción                                       | Autorización   |
| :------------------- | :------------------------------------------- | :------------- |
| `users:list`         | Lista todos los usuarios (incluye inactivos) | Sesión `ADMIN` |
| `users:getById`      | Obtiene un usuario por id                    | Sesión `ADMIN` |
| `users:create`       | Crea operador con rol y permisos             | Sesión `ADMIN` |
| `users:update`       | Edita datos, rol, permisos y estado          | Sesión `ADMIN` |
| `users:delete`       | Baja lógica (`active = 0`)                   | Sesión `ADMIN` |
| `users:toggleStatus` | Activa / desactiva la cuenta                 | Sesión `ADMIN` |

- `UserService` valida que todo usuario con rol CASHIER tenga un nombre de caja no vacío (máximo 80 caracteres), también cuando se edita o cambia el rol. El cajero inicia sesión con esa asignación; cada turno guarda su propio snapshot para identificar caja de origen en operaciones históricas.
- Los PIN de caja son únicos entre todos los usuarios (incluidos inactivos); los nombres de caja son únicos entre usuarios CASHIER, sin distinguir mayúsculas/minúsculas y también considerando registros inactivos. El dominio valida estas reglas al crear y al cambiar un PIN o una asignación de caja.

### Gating de módulos en el renderer

- `shared/lib/permissions.ts`: `getUserPermissions`, `hasPermission`, `canAccessTab`, `canManageUsers`.
- `DashboardLayout` filtra `TABS_CONFIG` según permisos y redirige la pestaña activa si deja de estar autorizada.
- `App.tsx` vuelve a validar `canAccessTab` antes de renderizar cada módulo (defensa en profundidad).
- `pos` es el núcleo operativo y **siempre** está disponible para cualquier sesión autenticada.

---

## 3. Flujo de Datos del Negocio, Ticket e Impuestos (Renderer → IPC → SQLite)

```text
SettingsGrid (ALT+7)
  ├─ [ALT+A] / "Editar Datos"        → BusinessInfoModal   (tabs: Negocio y Propietario | Plantilla de Ticket)
  └─ [ALT+T] / "Impuestos"           → TaxSettingsModal
       ├─ interruptor global (taxEnabled) + precios con impuesto incluido
       └─ TaxCatalogEditor → useTaxes() → window.api.taxes.* → IPC → TaxService → SqliteTaxRepository
                                                                     (guardia ADMIN)     (tabla taxes)

BusinessConfigProvider (app/providers)
  └─ useBusinessConfig()  →  settings.api.ts  →  window.api.settings.*
        └─ IPC → SettingsService (guardia ADMIN en escritura) → SqliteSettingsRepository
                                                               (tabla business_settings, fila 'default')

Consumidores de la configuración:
  POSView · SaleModal · TicketPreviewModal · CashShiftView · ProductTaxField
```

### Canales IPC (`IPC_CHANNELS.taxes`)

| Canal              | Acción                                                            | Autorización     |
| :----------------- | :---------------------------------------------------------------- | :--------------- |
| `taxes:list`       | Lista el catálogo (incluye inactivas por defecto)                 | Cualquier sesión |
| `taxes:create`     | Crea una alícuota                                                 | Sesión `ADMIN`   |
| `taxes:update`     | Edita nombre, tasa, código o estado                               | Sesión `ADMIN`   |
| `taxes:setDefault` | Marca la tasa aplicada a productos nuevos                         | Sesión `ADMIN`   |
| `taxes:remove`     | Borrado lógico (bloqueado si es predeterminada o tiene productos) | Sesión `ADMIN`   |

### Canales IPC (`IPC_CHANNELS.settings`)

| Canal                     | Acción                                                                   | Autorización                               |
| :------------------------ | :----------------------------------------------------------------------- | :----------------------------------------- |
| `settings:getBusiness`    | Lee la configuración única del establecimiento                           | Cualquier sesión (el POS necesita la tasa) |
| `settings:updateBusiness` | Persiste identidad, propietario, contacto, domicilio, ticket e impuestos | Sesión `ADMIN`                             |

### Reglas de validación del dominio (`SettingsService`)

- Razón social obligatoria; longitud máxima 160 caracteres.
- Si `taxIdType === 'RIF'`, el número de RIF debe tener formato válido venezolano (ej. `J-00000000-0`, prefijos J/V/E/G/P).
- Correo con formato válido cuando se informa; se normaliza a minúsculas.
- Moneda (`VES`, `USD`, `EUR`) y tipo de identificación fiscal (`RIF`, `NONE`) deben pertenecer al catálogo de `@shared/contracts`.
- Cambiar la moneda requiere tasas BCV USD/VES y/o EUR/VES disponibles; si existe cualquier caja abierta, el backend bloquea el cambio e informa qué cajas están abiertas. La conversión operativa y la actualización de `business_settings` se ejecutan en una única transacción.
- La tasa oficial se obtiene por HTTPS de DolarApi (`ve.dolarapi.com/v1/dolares/oficial`, con respaldo en `/v1/dolares` filtrando `fuente: 'oficial'`). Si la API responde con una tasa válida, se considera vigente aunque su `fechaActualizacion` corresponda al último día hábil: el BCV no publica fines de semana ni feriados. Solo se marca `isStale` si la fecha supera los 7 días o si no hay tasa guardada y la API falló. Anteriormente el plazo era 36 h, lo que bloqueaba el cambio de moneda durante el fin de semana con la última tasa del viernes.
- La migración 026 agrega snapshots de moneda a ventas, turnos, movimientos de efectivo, clientes/deudas/pagos y Kardex, además de tablas de tasas USD/EUR e historial de cambios. El cambio convierte precios/costos de productos no eliminados (activos o inactivos), escalas por mayoreo, clientes no eliminados (crédito/deuda/saldo a favor), deudas pendientes/parciales y ventas pausadas. Los pagos ya registrados, tickets emitidos, turnos cerrados y movimientos históricos conservan sus importes y moneda de origen.
- `taxRate` debe ser un porcentaje finito entre `0` y `100`.
- Con `taxEnabled` activo, `taxName` no puede quedar vacío (fallback `IVA`).
- País por defecto: Venezuela.
- `updatedAt` / `updatedBy` se generan en el adaptador; el renderer nunca los envía.
- Auto-reparación: si la fila `default` no existe, el adaptador la recrea con valores de fábrica.

---

## 4. Mapa de Archivos del Módulo

```text
novus-post/src/
├── main/
│   ├── domain/users/
│   │   └── user.service.ts                  # Reglas RBAC, validaciones y guardias de sesión ADMIN
│   ├── domain/settings/
│   │   └── settings.service.ts              # Validaciones fiscales/tributarias y guardia ADMIN
│   ├── domain/taxes/
│   │   ├── tax.entity.ts                    # Normalización, validaciones y guardas de borrado
│   │   └── tax.service.ts                   # CRUD del catálogo con guardia ADMIN
│   ├── domain/brands/
│   │   ├── brand.entity.ts                  # Normalización y validaciones de marcas
│   │   └── brand.service.ts                 # CRUD de marcas
│   ├── domain/suppliers/
│   │   ├── supplier.entity.ts               # Normalización y validaciones de proveedores
│   │   └── supplier.service.ts              # CRUD de proveedores
│   ├── domain/product-types/
│   │   ├── product-type.entity.ts           # Normalización y validaciones de tipos
│   │   └── product-type.service.ts          # CRUD de tipos de producto
│   ├── ports/
│   │   └── password-hasher.port.ts          # Contrato para hash/verificación de contraseñas
│   ├── adapters/security/
│   │   └── scrypt-password-hasher.ts        # Hash scrypt y actualización gradual de credenciales antiguas
│   │   ├── user.repository.ts               # Puerto con búsquedas por usuario/correo (incluye soft-deleted)
│   │   ├── tax.repository.ts                # Puerto findAll/findDefault/create/update/softDelete/countProducts
│   │   ├── brand.repository.ts              # Puerto BrandRepository
│   │   ├── supplier.repository.ts           # Puerto SupplierRepository
│   │   ├── product-type.repository.ts       # Puerto ProductTypeRepository
│   │   └── settings.repository.ts           # Puerto getBusiness/updateBusiness
│   ├── adapters/persistence/sqlite/
│   │   ├── users.sqlite.ts                  # CRUD + soft delete + saneo de permisos JSON
│   │   ├── taxes.sqlite.ts                  # Catálogo de alícuotas + tasa predeterminada única
│   │   ├── brands.sqlite.ts                 # CRUD de marcas
│   │   ├── suppliers.sqlite.ts              # CRUD de proveedores
│   │   ├── product-types.sqlite.ts          # CRUD de tipos de producto
│   │   ├── settings.sqlite.ts               # Fila única 'default' + auto-reparación + auditoría (municipio, parroquia)
│   │   └── migrations/
│   │       ├── 007_user_permissions.ts      # Columna `permissions` y presets iniciales
│   │       ├── 008_business_settings.ts     # Tabla `business_settings` y seed demostrativo (Venezuela, RIF, VES)
│   │       ├── 015_taxes.ts                 # Tabla `taxes`, seed de alícuotas y `products.tax_id`
│   │       ├── 016_brands_suppliers_product_types.ts  # Tablas brands, suppliers, product_types + columnas en products
│   │       ├── 017_product_barcodes.ts      # Tabla `product_barcodes` (códigos múltiples)
│   │       ├── 018_product_price_tiers.ts   # Tabla `product_price_tiers` (escalas de mayoreo)
│   │       ├── 019_combo_items.ts           # Tabla `combo_items` (bundles con desglose a Kardex)
│   │       ├── 020_product_variants.ts      # products.parent_id / attributes / variant_attrs
│   │       ├── 021_product_batches.ts       # product_batches + products.track_batches (FEFO)
│   │       ├── 022_sale_item_traceability.ts  # sale_items.is_combo / combo_id / batches_json
│   │       └── 030_business_logo.ts         # Columna `logo_data` en business_settings
│   ├── adapters/hardware/
│   │   └── barcode-label-printer.ts         # Diálogo nativo de impresión de etiquetas
│   └── ipc/
│       ├── users.ipc.ts                     # Handlers 'users:*' delegando en UserService
│       ├── settings.ipc.ts                  # Handlers 'settings:getBusiness' / 'settings:updateBusiness'
│       └── index.ts                         # Inyección: UserService, SettingsService, SqliteSettingsRepository
│
├── shared/
│   ├── contracts/
│   │   ├── user.contract.ts                 # PermissionKey, presets por rol, DTOs y UsersApi
│   │   ├── settings.contract.ts             # BusinessConfig, monedas VES/USD/EUR, tipos RIF/NONE y SettingsApi
│   │   ├── tax.contract.ts                  # TaxRate, TaxInput y TaxesApi
│   │   ├── brand.contract.ts                # Brand, BrandInput y BrandFilter
│   │   ├── supplier.contract.ts             # Supplier, SupplierInput y SupplierFilter
│   │   ├── product-type.contract.ts         # ProductType, ProductTypeInput y ProductTypeFilter
│   │   └── api.contract.ts                  # Canales IPC_CHANNELS.users / .settings / .taxes / .brands / .suppliers / .productTypes
│   ├── lib/tax.ts                           # Motor de cálculo fiscal compartido (main + renderer)
│   └── lib/permissions.ts (en renderer)     # Helper de gating de pestañas
│
└── renderer/src/
    ├── app/
    │   ├── DashboardLayout.tsx              # Filtra pestañas por permisos
    │   ├── providers/BusinessConfigProvider.tsx # Carga/guarda configuración y refresca el contexto
    │   └── router/tabs.config.tsx           # Mapa tab → módulo
    ├── shared/
    │   ├── hooks/useBusinessConfig.ts       # Contexto global de negocio/ticket/impuestos
    │   ├── hooks/useTaxes.ts                # Estado del catálogo de alícuotas (CRUD + predeterminada)
    │   ├── hooks/useBrands.ts               # Estado del catálogo de marcas
    │   ├── hooks/useSuppliers.ts            # Estado del catálogo de proveedores
    │   ├── hooks/useProductTypes.ts         # Estado del catálogo de tipos de producto
    │   └── lib/businessConfig.ts            # Defaults (Venezuela, VES, RIF), dirección e isValidRif
    └── features/settings/
        ├── SettingsGrid.tsx                 # Orquestador de tarjetas, feedback y [ALT+U/A/T/O]
        ├── api/users.api.ts                 # Wrapper IPC + fallback en memoria para preview web
        ├── api/settings.api.ts              # Wrapper IPC de configuración del negocio
        ├── hooks/useUsers.ts                # Estado de usuarios (reload, CRUD, toggle, clearError)
        └── components/
            ├── SettingsCard.tsx             # Tarjeta reutilizable WinUI 3
            ├── UserManagerModal.tsx         # Contenedor del submódulo (búsqueda, filtros, borrado)
            ├── UserTable.tsx                # Tabla densa con guardias de auto-edición
            ├── UserFormModal.tsx            # Alta/edición de credenciales, rol y permisos
            ├── UserPermissionsPicker.tsx    # Matriz de módulos y acciones críticas
            ├── BusinessInfoModal.tsx        # Contenedor 2 tabs (negocio/propietario + ticket)
            ├── BusinessLogoField.tsx        # Carga, vista previa y eliminación del logo del negocio
            ├── BusinessIdentityForm.tsx     # Identidad fiscal, propietario, contacto y domicilio
            ├── TicketTemplateForm.tsx       # Encabezado, pie, leyenda legal y toggles
            ├── TaxSettingsModal.tsx         # Interruptor global + IVA incluido + simulación
            ├── TaxCatalogEditor.tsx         # CRUD del catálogo de alícuotas (ADMIN)
            ├── CatalogEditor.tsx            # Editor genérico de catálogos (marcas, proveedores, tipos)
            ├── ProductCatalogsSettingsModal.tsx  # Modal de gestión de catálogos de producto
            ├── DatabaseBackupModal.tsx      # Integridad, historial, respaldo, optimización y restauración
```

---

## 5. Atajos de Teclado del Módulo

|    Atajo    | Acción                                                                      |
| :---------: | :-------------------------------------------------------------------------- |
| `[ALT + 7]` | Cambiar a pestaña **Ajustes del Sistema** si está autorizada                |
| `[ALT + U]` | Abrir **Gestión de Usuarios, Roles y Permisos** (solo `ADMIN`)              |
| `[ALT + A]` | Abrir **Datos del Negocio y Plantilla de Ticket** (solo `ADMIN`)            |
| `[ALT + T]` | Abrir **Impuestos y Facturación** (solo `ADMIN`)                            |
| `[ALT + O]` | Abrir **Catálogos de Producto** (marcas, proveedores, tipos) (solo `ADMIN`) |

---

## 6. Tareas Pendientes / Deuda Técnica

- ⚠️ **Impresora y gaveta:** los formatos A4/80mm/58mm generan PDF y abren el diálogo de impresión nativo según el modo configurado. No existe integración física ESC/POS ni pulso de gaveta, y la validación final de escala, márgenes y corte requiere impresora/controlador reales.
- ✅ **Respaldo asociado a la cuenta:** al crear una copia, NovusPOS conserva primero el respaldo local verificado y luego intenta guardar otra copia en la cuenta afiliada. Si no hay cuenta vinculada o el envío falla, la copia local permanece. La última copia local puede exportarse a una ubicación elegida; la restauración desde la cuenta requiere conexión a Internet y confirmación explícita.
- ⚠️ **Recuperación ante falla eléctrica durante restauración:** hacer prueba manual en Windows con copias reales antes de certificar el flujo como recuperación de contingencia.
- ⚠️ **Recuperación de acceso:** OTP y cambio de contraseña requieren el servicio de autenticación remoto; no hay recuperación local offline ni código maestro.
- ✅ **Impuesto multi-alícuota por producto:** implementado con el catálogo `taxes` + `products.tax_id` + desglose `sale_taxes` (migración 015). Pendiente: reportes fiscales que agrupen por tasa y libro de ventas exportable.
- ✅ **Catálogos de producto (marcas, proveedores, tipos):** implementado con migración 016 (`brands`, `suppliers`, `product_types` + columnas en `products`), servicios de dominio, IPC, renderer y formularios de producto.
- ✅ **Códigos de barras múltiples y precios por mayoreo:** migraciones 017 (`product_barcodes`) y 018 (`product_price_tiers`). Se gestionan en la pestaña de edición de producto; el POS resuelve el precio por cantidad y el backend recalcula con la misma lógica (`shared/lib/product-pricing.ts` + `computeSaleTotals`).
- ✅ **Etiquetas de códigos de barras:** vista previa SVG, impresión mediante diálogo nativo de Windows y exportación PDF con dimensiones y cantidad configurables (máximo 500). La salida física requiere controlador compatible y sigue pendiente de prueba en una impresora real; no usa ESC/POS/ZPL.
- ✅ **Combos / bundles reales:** migración 019 (`combo_items`). Se configuran en la pestaña de edición de producto cuando el tipo es Combo / Kit; al cobrar, `SalesService` desglosa el consumo entre componentes y genera movimientos Kardex `COMBO` (stock del combo derivado de sus componentes).
- ✅ **Variantes talla/color:** migración 020 (`products.parent_id`, `attributes`, `variant_attrs`). Cada variante es un producto hijo independiente con SKU/precio/stock propios; se prohíben variantes anidadas. Se gestionan desde la pestaña "Variantes" del producto padre.
- ✅ **Lotes y caducidad:** migración 021 (`product_batches`, `products.track_batches`). Salidas FEFO con movimientos Kardex por lote; lote inicial automático al activar control de lotes; UI con insignias de vencimiento. Se gestionan desde la pestaña "Lotes y Caducidad" del producto.
- ✅ **Auditoría de integración (migración 022):** se corrigió la devolución de combos y lotes (antes reponía el producto equivocado y perdía stock de lotes) con trazabilidad en `sale_items`; los servicios (`trackStock = false`) ahora se pueden vender sin stock; los ajustes manuales sobre servicios/combos se bloquean con mensaje claro; la baja de producto cascadea a variantes, lotes y relaciones de combo. Ver contextos 02/03/04/05.
- **Multi-caja LAN:** usuarios, configuración comercial y operaciones de negocio se resuelven en la Maestra. El Satélite no puede inspeccionar, optimizar, respaldar, restaurar ni descargar una base local: el mantenimiento SQLite y la recuperación OTP quedan reservados a la Maestra para evitar divergencias.

## 7. Estado de integración

- Usuarios, roles/permisos, identidad comercial, plantilla de ticket e impuestos se leen/guardan mediante servicios e IPC conectados a SQLite; los cambios de catálogos validan ADMIN en `main`.
- La moneda operativa VES/USD/EUR gobierna los montos y símbolos de POS, inventario, caja, clientes, Kardex y reportes. USD/EUR muestran referencia informativa en VES; en VES no se convierte el total. La conversión al cambiar la moneda es transaccional y exige tasas BCV vigentes y caja cerrada.
- Una falla al leer la configuración fiscal muestra error/reintento y bloquea la edición hasta leer SQLite. Un rechazo al guardar (por ejemplo, intentar cambiar la moneda con una caja abierta) se muestra en el modal, pero no marca como fallida la lectura ni deshabilita los submódulos de negocio y ticket o impuestos.
- La cantidad de productos vendidos por peso o volumen se captura manualmente en el POS; kilogramo y litro admiten hasta tres decimales. No hay integración de lectura de peso desde periféricos.
- El mantenimiento de DB usa los canales `database:getStatus`, `database:listBackups`, `database:createBackup`, `database:exportLatestBackup`, `database:verifyIntegrity`, `database:optimize` y `database:restoreBackup`; las operaciones administrativas requieren `ADMIN` en backend.
- Los respaldos locales quedan en `app.getPath('userData')/backups`; los de una cuenta afiliada, en `userData/accounts/<accountId>/backups`. La restauración guarda primero un respaldo preventivo y requiere reiniciar la aplicación para reabrir la conexión en la base recuperada.
- La base URL remota proviene de `API_CONFIG` y el token se obtiene de la cuenta afiliada activa en main. Si no hay token, el respaldo local se conserva sin envío; si la transferencia falla, se conserva e informa el estado sin exponer el detalle técnico en la interfaz.
- El cajero recibe `CAN_MANUAL_CASH_MOVEMENTS` por el preset de rol y la migración de Caja, mientras que la administración de usuarios y permisos permanece exclusiva de ADMIN.
- La migración histórica `010_scale_config.ts` se conserva registrada para mantener el orden y la compatibilidad con bases existentes; no hay servicio, IPC ni interfaz activa asociados.

## 8. Preferencias del escritorio y notificaciones

- `DesktopPreferencesProvider` conserva en `localStorage` por instalación el sonido al agregar artículos en el POS y los toggles de notificaciones. El modal se abre desde la tarjeta **Preferencias del escritorio** de Ajustes; estos datos no se comparten por la base LAN. La selección de tema claro/oscuro queda fuera de esta versión.
- El sonido es un tono breve generado por Web Audio y se reproduce solo cuando el usuario agrega un producto al carrito y la preferencia está activa.
- Las alertas de stock se guardan en SQLite en las tablas `desktop_notifications` y `desktop_low_stock_state` (migración `033_desktop_notifications`). Se calcula el stock efectivo mediante `ProductRepository`, se avisa al alcanzar `minStock`, se evita repetir la alerta mientras siga bajo el mínimo y se rearma al recuperar existencias. Los canales que cambian inventario/productos, ventas, devoluciones, lotes y componentes de combos vuelven a revisar el stock tras guardar exitosamente.
- El servicio omite alertas locales en terminales Satélite; las operaciones LAN que llegan a la Caja Maestra generan allí la alerta. La bandeja y el contador solo se presentan a una sesión local `ADMIN`; las alertas son internas a NovusPOS, no notificaciones nativas de Windows.
- Los avisos del superadministrador reutilizan `GET /api/v1/panel/notifications`, `POST /api/v1/panel/notifications/mark-read` y los canales privados Reverb `notifications.all` / `notifications.{userId}` de Laravel. El token de afiliación se mantiene en `main` y nunca se expone al renderer. Una respuesta 401 notifica el rechazo del token al flujo de afiliación; otros fallos remotos se muestran en la bandeja sin ocultar las alertas locales.
- La configuración pública del cliente Reverb acepta `NOVUS_REVERB_APP_KEY`, `NOVUS_REVERB_HOST`, `NOVUS_REVERB_PORT` y `NOVUS_REVERB_SCHEME` (o sus equivalentes Vite `VITE_REVERB_*`). El host/protocolo de la API se usan como valores por defecto y el puerto predeterminado es 8080.
- Contratos/canales IPC en `desktopNotifications`: `configure`, `list`, `markRead`, `markAllRead` y evento `event`. La conexión en tiempo real se activa únicamente mientras la preferencia esté habilitada y exista una sesión local ADMIN.
- En pruebas LAN, Reverb debe permanecer activo junto a Laravel. Desde `novuspos-api/`, `npm run serve:lan:realtime` inicia ambos servicios; el escritorio usa el host derivado de `NOVUS_API_URL` salvo que `NOVUS_REVERB_HOST` lo reemplace.

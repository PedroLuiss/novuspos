/** Copy original de la landing (auditado contra novus-post/docs/context/). Fuente de los valores iniciales. */
import type {
  LandingBranding,
  LandingComparisonRow,
  LandingConfig,
  LandingFeature,
  LandingFaq,
  LandingProductCapability,
  LandingProductGroup,
  LandingProductVariety,
  LandingScreenshot,
  LandingSectionId,
  LandingSectionState,
} from './types'

export const SECTION_ORDER: LandingSectionId[] = ['features', 'products', 'comparison', 'pricing', 'faq', 'finalCta']

export const SECTION_LABELS: Record<LandingSectionId, string> = {
  features: 'Características',
  products: 'Productos',
  comparison: 'Comparativa',
  pricing: 'Precios',
  faq: 'Preguntas frecuentes',
  finalCta: 'Cierre y descarga',
}

export const FEATURE_CATALOG_VERSION = 2
export const FEATURE_CATALOG_ADDITIONS = ['multicaja-lan', 'monitoreo-cajeros', 'tickets-pdf'] as const

/** Iconos y tonos fijos: el dueño edita textos, no la identidad visual de cada tarjeta. */
export const FEATURE_VISUALS = [
  { icon: 'point_of_sale', iconTone: 'primary', badgeTone: 'primary' },
  { icon: 'table_view', iconTone: 'secondary', badgeTone: 'secondary' },
  { icon: 'history_edu', iconTone: 'neutral', badgeTone: 'neutral' },
  { icon: 'account_balance_wallet', iconTone: 'neutral', badgeTone: 'neutral' },
  { icon: 'balance', iconTone: 'primary', badgeTone: 'primary' },
  { icon: 'badge', iconTone: 'secondary', badgeTone: 'secondary' },
  { icon: 'lan', iconTone: 'primary', badgeTone: 'primary' },
  { icon: 'groups', iconTone: 'secondary', badgeTone: 'secondary' },
  { icon: 'picture_as_pdf', iconTone: 'neutral', badgeTone: 'neutral' },
] as const

export const TRUST_BADGE_ICONS = ['terminal', 'storage', 'wifi_off', 'verified'] as const

export const PRODUCT_GROUP_VISUALS = [
  { icon: 'shopping_bag', iconTone: 'primary' },
  { icon: 'scale', iconTone: 'secondary' },
  { icon: 'style', iconTone: 'neutral' },
  { icon: 'inventory_2', iconTone: 'primary' },
] as const

export const PRODUCT_CAPABILITY_ICONS = [
  'qr_code_2',
  'payments',
  'local_offer',
  'receipt_long',
  'calendar_month',
  'inventory',
] as const

export const FAQ_VISUALS = [
  { icon: 'database', iconTone: 'primary' },
  { icon: 'settings_input_hdmi', iconTone: 'secondary' },
  { icon: 'computer', iconTone: 'neutral' },
] as const

const defaultSections: LandingSectionState[] = SECTION_ORDER.map((id) => ({ id, visible: true }))

const defaultFeatures: LandingFeature[] = [
  {
    id: 'terminal-ventas',
    title: 'Terminal de Ventas',
    description:
      'Encuentra productos por nombre, código o código de barras y cobra en efectivo, tarjeta, mixto o crédito. Usa lectores USB o Bluetooth compatibles que funcionan como teclado, deja ventas en espera y cambia de módulo con un atajo.',
    badge: '⚡ Búsqueda rápida y cobro sin complicaciones',
  },
  {
    id: 'inventario',
    title: 'Inventario claro y al día',
    description:
      'Consulta existencias y precios, registra entradas masivas con costos y precios de venta, controla mermas y prepara etiquetas. Los movimientos quedan en el historial de cada producto.',
    badge: '📦 Importa y exporta tu catálogo desde Excel o CSV',
  },
  {
    id: 'kardex',
    title: 'Historial de cada producto',
    description:
      'Cada entrada, salida, venta o devolución queda registrada con fecha, usuario y motivo. Consulta el historial completo de tus productos y expórtalo a Excel o PDF cuando lo necesites.',
    badge: '🛡 Información clara para tu auditoría',
  },
  {
    id: 'corte-z',
    title: 'Cierre de caja sin sorpresas',
    description:
      'Compara lo que debería haber en tu caja con lo que contaste y ve de inmediato si hay sobrante o faltante. Incluye ventas, abonos, ingresos y gastos del turno para que cierres con tranquilidad.',
    badge: '💰 Cuadratura clara en cada turno',
  },
  {
    id: 'venta-por-peso',
    title: 'Venta por peso',
    description:
      'Ingresa manualmente la cantidad al vender por kilo o litro. El sistema admite fracciones para que cobres cada producto con precisión.',
    badge: '✍ Cantidades fraccionarias en la venta',
  },
  {
    id: 'creditos',
    title: 'Clientes y créditos',
    description:
      'Conoce de un vistazo el saldo, el límite y los abonos de quienes compran a crédito. Los pagos se aplican a las deudas más antiguas y se reflejan de inmediato en la caja de tu turno.',
    badge: '💳 Cobros visibles al instante en tu caja',
  },
  {
    id: 'multicaja-lan',
    title: 'Varias cajas en tu red local',
    description:
      'Conecta terminales Satélite a una Caja Maestra por la red Wi-Fi o LAN del negocio. Las operaciones se registran en la Maestra; cada Satélite necesita mantener conexión con ella para trabajar.',
    badge: '🔗 Operación compartida dentro de tu negocio',
  },
  {
    id: 'monitoreo-cajeros',
    title: 'Monitoreo de cajeros y turnos',
    description:
      'El administrador consulta cajeros, cajas abiertas, ventas y efectivo esperado. También puede iniciar el cierre de un turno abierto y revisar el arqueo desde el monitor.',
    badge: '👥 Control administrativo de las cajas',
  },
  {
    id: 'tickets-pdf',
    title: 'Tickets en el formato que necesitas',
    description:
      'Genera documentos de venta en PDF para papel carta y tickets continuos de 80 mm o 58 mm. Descárgalos o envíalos a una impresora disponible; el resultado físico depende del controlador y el papel.',
    badge: '🧾 A4, 80 mm y 58 mm',
  },
]

const defaultComparisonRows: LandingComparisonRow[] = [
  {
    capacity: 'Trabajo sin internet',
    novuspos: '✓ Con licencia activa, la Caja Maestra cobra y consulta su catálogo local aunque se interrumpa internet',
    web: '× Depende de la conexión para cobrar',
  },
  {
    capacity: 'Velocidad al buscar productos',
    novuspos: '✓ Busca por nombre, código o código de barras en el catálogo local',
    web: 'La disponibilidad puede depender de la conexión y del servicio',
  },
  {
    capacity: 'Venta por peso',
    novuspos: '✓ Ingresa manualmente cantidades fraccionarias',
    web: 'Depende de las funciones de cada sistema',
  },
  {
    capacity: 'Tickets y documentos de venta',
    novuspos: '✓ Tickets en 80 mm, 58 mm o carta, listos para descargar',
    web: 'Abre una ventana de impresión del navegador',
  },
  {
    capacity: 'Precio de la suscripción',
    novuspos: 'Consulta los planes disponibles en la sección de precios.',
    web: 'Depende del proveedor y del plan seleccionado',
  },
]

const defaultProductGroups: LandingProductGroup[] = [
  {
    title: 'Lo de todos los días',
    description:
      'Abarrotes, refrescos, lácteos, panadería, limpieza, cuidado personal, frutas y hortalizas. Puedes crear las categorías de tu negocio y agregar productos con o sin foto.',
    example: 'Arroz, aceite, gaseosas, queso blanco, pan canilla, detergente, champú, cambur.',
  },
  {
    title: 'Por pieza, por caja o por peso',
    description:
      'Hay artículos que se cuentan y otros que se pesan. Trabajas con piezas, cajas y paquetes, o con kilogramos y litros cuando vendes a granel. En esos casos la cantidad admite fracciones: 1,450 kg se cobra por 1,450 kg, no por dos.',
    example: 'Aguacate 1,450 kg • caja de 12 refrescos • detergente por litro.',
  },
  {
    title: 'Tallas, colores y presentaciones',
    description:
      'Un producto puede tener varias versiones. Defines los atributos una sola vez y cada versión guarda su propio código, precio y existencia. En el carrito aparece la versión que elegiste; la ficha general no se cobra por error.',
    example: 'Camiseta talla M azul • botella de 600 ml • botella de 1,5 L.',
  },
  {
    title: 'Combos, servicios e insumos',
    description:
      'Arma paquetes con lo que ya vendes —pan con jamón y queso, shampoo con jabón— y el sistema calcula cuántos puedes preparar con el stock disponible. Al cobrar, descuenta cada producto del paquete. También caben servicios que no consumen existencias e insumos que usas en tu producción.',
    example: 'Combo desayuno • envío a domicilio • materia prima para tu negocio.',
  },
]

const defaultProductVarieties: LandingProductVariety[] = [
  { category: 'Bebidas', items: ['Gaseosa 600 ml', 'Agua mineral', 'Jugo de naranja', 'Cerveza 355 ml'] },
  { category: 'Lácteos y huevos', items: ['Leche 1 L', 'Queso blanco', 'Yogur natural', 'Cartón de huevos'] },
  { category: 'Despensa', items: ['Arroz 1 kg', 'Caraotas 1 kg', 'Harina de maíz 1 kg', 'Aceite 900 ml', 'Pasta 1 kg', 'Café molido'] },
  { category: 'Snacks y dulces', items: ['Platanitos', 'Galletas', 'Chocolate', 'Maní tostado'] },
  { category: 'Panadería', items: ['Pan canilla', 'Pan campesino', 'Cachitos', 'Golfeados', 'Pan de sándwich'] },
  { category: 'Limpieza', items: ['Detergente 1 kg', 'Suavizante', 'Cloro', 'Papel higiénico', 'Servilletas'] },
  { category: 'Cuidado personal', items: ['Jabón de baño', 'Champú 400 ml', 'Crema dental', 'Desodorante', 'Afeitadoras'] },
  { category: 'Frutas y hortalizas', items: ['Cambur', 'Tomate', 'Aguacate', 'Limón', 'Cebolla'] },
]

const defaultProductCapabilities: LandingProductCapability[] = [
  {
    title: 'Códigos de barras',
    description: 'Guarda más de un código por producto y búscalo con un lector USB o Bluetooth compatible que funcione como teclado. Las etiquetas salen en el tamaño que elijas.',
  },
  {
    title: 'Costo y ganancia',
    description: 'Entras el costo y el porcentaje de ganancia y el precio de venta se calcula solo. Si quieres redondear, lo cambias a mano.',
  },
  {
    title: 'Precios por mayoreo',
    description: 'Defines rangos por cantidad. Si el cliente lleva varias piezas, el precio que corresponde aparece automáticamente en el carrito.',
  },
  {
    title: 'Impuestos por producto',
    description: 'Cada artículo tiene su tasa: general, reducida, exenta o la que uses en tu negocio. El desglose se ve en el ticket.',
  },
  {
    title: 'Lotes y caducidad',
    description: 'Registras lote y fecha de vencimiento. Los productos que vencen primero son los que se descuentan primero.',
  },
  {
    title: 'Existencias y avisos',
    description: 'Registra entradas masivas con costo y precio de venta, mermas y stock mínimo. La tabla avisa cuando algo se está acabando.',
  },
]

const defaultFaqs: LandingFaq[] = [
  {
    id: 'sin-internet',
    question: '¿Puedo seguir trabajando si no hay internet?',
    answer:
      'Sí. Con una suscripción activa, la Caja Maestra puede continuar las operaciones locales si se interrumpe internet. Las terminales Satélite necesitan conexión local con la Maestra y no tienen cola de operaciones sin conexión. También necesitas internet para afiliar o renovar la cuenta, verificar la licencia, recuperar la contraseña, enviar reportes de soporte y consultar la tasa BCV.',
  },
  {
    id: 'venta-por-peso',
    question: '¿Puedo vender productos por peso?',
    answer:
      'Sí. Al agregar el producto, escribe la cantidad en el carrito. Se admiten fracciones para artículos vendidos por kilo o litro, y puedes descargar el ticket en 80 mm, 58 mm o tamaño carta.',
  },
  {
    id: 'requisitos',
    question: '¿Qué necesito para empezar?',
    answer:
      'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.',
  },
  {
    id: 'suscripcion',
    question: '¿Qué pasa si vence la suscripción o rechazan mi pago?',
    answer:
      'El sistema de escritorio se bloquea hasta que renueves la suscripción y actives una clave válida. Si tu pago está en revisión, puedes seguir usando NovusPOS mientras la clave provisional esté activa; si el pago se rechaza, tendrás que generar un nuevo pago y activar la clave correspondiente.',
  },
]

const defaultScreenshots: LandingScreenshot[] = [
  {
    src: '/imagen/novusposventa.png',
    alt: 'Terminal de ventas NovusPOS: catálogo, carrito con cantidad por peso ingresada manualmente y cobro rápido',
    fit: 'contain',
  },
  {
    src: '/imagen/novuspos_producto.png',
    alt: 'Módulo de productos NovusPOS: catálogo e inventario con stock y precios',
    fit: 'contain',
  },
  {
    src: '/imagen/novuspos_kardex.png',
    alt: 'Módulo de Kardex NovusPOS: auditoría y trazabilidad de movimientos de inventario',
    fit: 'contain',
  },
  {
    src: '/imagen/novus_caja.png',
    alt: 'Módulo de caja NovusPOS: turno, arqueo de efectivo y corte Z',
    fit: 'cover',
  },
  {
    src: '/imagen/novus_cliente.png',
    alt: 'Módulo de clientes NovusPOS: directorio, créditos y abonos',
    fit: 'contain',
  },
]

const defaultLogos: LandingBranding = {
  header: { src: '/novuspos-logo.png', alt: 'Logo de NovusPOS' },
  footer: { src: '/novuspos-logo.png', alt: 'Logo de NovusPOS' },
}

/** Estado inicial completo; es inmutable y sirve para restaurar la landing original. */
export const LANDING_DEFAULTS: LandingConfig = {
  theme: {
    primary: '#003ec7',
    primaryContainer: '#0052ff',
    secondary: '#006c49',
    surface: '#f7f9fb',
    onSurface: '#191c1e',
  },
  sections: defaultSections,
  screenshots: defaultScreenshots,
  logos: defaultLogos,
  download: null,
  copy: {
    header: {
      features: 'Características',
      products: 'Productos',
      pricing: 'Precios',
      docs: 'Preguntas frecuentes',
      login: 'Iniciar Sesión',
    },
    hero: {
      headlineLead: 'El punto de venta para Windows que tu negocio necesita: ',
      headlineAccent: 'rápido, confiable',
      headlineTail: ' para el trabajo diario',
      sloganLabel: 'Lema oficial:',
      slogan: 'NovusPOS — Diseñado para crecer contigo',
      description:
        'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, la Caja Maestra mantiene sus operaciones locales aunque se interrumpa internet; las terminales Satélite necesitan conexión LAN con ella. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.',
      primaryCta: 'Descargar para Windows',
      primaryCtaNote: 'Disponible después de iniciar sesión',
      secondaryCta: 'Ver capturas del sistema',
      trustBadges: [
        'Instalador para Windows',
        'Datos locales en tu equipo',
        'Operación local con licencia activa',
        'Requiere suscripción activa',
      ],
    },
    features: {
      catalogVersion: FEATURE_CATALOG_VERSION,
      eyebrow: 'PENSADO PARA TU DÍA A DÍA',
      title: 'Todo para vender, controlar tu inventario y cerrar el día con confianza',
      description:
        'La Caja Maestra puede continuar las operaciones locales cuando se interrumpe internet con una suscripción activa. Las terminales Satélite requieren conexión con ella.',
      items: defaultFeatures,
    },
    products: {
      eyebrow: 'CATÁLOGO DE PRODUCTOS',
      title: 'Cualquier producto tiene su lugar aquí',
      description:
        'Abarrotes, ropa, comida por peso, paquetes o servicios. Te contamos cómo puedes darlos de alta y qué datos guarda cada uno para que cobrar sea rápido.',
      catalogTitle: 'Así se ve el catálogo de un abasto',
      catalogDescription:
        'Productos con nombre y medida, tal como los pones en su ficha. Puedes tener todos estos a la vez y seguir agregando los tuyos.',
      capabilitiesTitle: 'Cada ficha guarda lo que necesitas al cobrar',
      capabilitiesDescription:
        'Estos datos se llenan una sola vez y después aparecen donde hacen falta: al buscar el producto, en el carrito y en el ticket.',
      groups: defaultProductGroups,
      varieties: defaultProductVarieties,
      capabilities: defaultProductCapabilities,
    },
    comparison: {
      eyebrow: 'NOVUSPOS FRENTE A UN POS EN NUBE',
      title: '¿Por qué elegir NovusPOS para tu negocio?',
      description: '',
      capacityHeader: 'Capacidad Operativa',
      novusposHeader: 'NovusPOS',
      webHeader: 'Sistemas POS en Navegador Web',
      rows: defaultComparisonRows,
    },
    pricing: {
      eyebrow: 'PRECIO TRANSPARENTE • CERO SORPRESAS',
      title: 'Elige cómo quieres pagar',
      description:
        'Elige un plan mensual o anual según las opciones vigentes. Consulta sus condiciones antes de pagar; NovusPOS no cobra comisiones sobre tus ventas.',
      compatibility: 'Para Windows',
      benefits: [
        { strong: 'Instalación completa', rest: ' en tu computadora, lista para trabajar desde el primer día.' },
        { strong: 'Catálogo y ventas', rest: ' sin costos por volumen ni comisiones sobre tus ventas.' },
        { strong: 'Venta por peso', rest: ' con cantidades fraccionarias ingresadas manualmente.' },
        { strong: 'Cierre de caja, control de efectivo', rest: ' e historial completo de movimientos.' },
        { strong: 'Soporte desde la propia aplicación', rest: ', sin salir del programa.' },
        { strong: 'Respaldos de tu información', rest: ' y restauración cuando lo necesites.' },
      ],
      cta: 'Descargar para Windows',
      ctaNote: 'El periodo de prueba depende de la configuración vigente.',
      footnote: 'Consulta las condiciones de activación disponibles para tu cuenta.',
    },
    faq: {
      eyebrow: 'PREGUNTAS FRECUENTES',
      title: 'Todo lo que necesitas saber antes de instalar',
      description: '',
      items: defaultFaqs,
    },
    finalCta: {
      eyebrow: 'EMPIEZA CUANDO ESTÉS LISTO',
      title: 'Descarga NovusPOS y lleva el control total de tu negocio',
      description:
        'Instala el programa, agrega tus productos desde Excel o empieza a vender de inmediato. Diseñado para crecer contigo.',
      button: 'Descargar instalador de Windows',
      note: 'El periodo de prueba depende de la configuración vigente.',
    },
    footer: {
      description:
        'Diseñado para crecer contigo. Software de punto de venta para comercios que quieren vender, controlar su inventario y cerrar el día con confianza.',
      legal: '© 2026 NovusPOS. Todos los derechos reservados.',
      status: 'Tu operación local, bajo tu control',
      currency: 'Moneda según cada plan',
      columns: [
        {
          title: 'Producto',
          links: [
            { label: 'Punto de Venta', href: '#caracteristicas' },
            { label: 'Venta por peso', href: '#caracteristicas' },
            { label: 'Cobro rápido', href: '#caracteristicas' },
            { label: 'Planes y precios', href: '#precios' },
          ],
        },
        {
          title: 'Ayuda',
          links: [
            { label: 'Guía de uso', href: '' },
            { label: 'Centro de ayuda', href: '' },
            { label: 'Novedades', href: '' },
            { label: 'Preguntas frecuentes', href: '#preguntas-frecuentes' },
          ],
        },
        {
          title: 'Legal',
          links: [
            { label: 'Política de Privacidad', href: '/privacidad' },
            { label: 'Términos del Servicio', href: '/terminos' },
          ],
        },
      ],
    },
  },
}

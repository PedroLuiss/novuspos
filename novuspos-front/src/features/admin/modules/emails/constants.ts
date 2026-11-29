import type { EmailDraft, EmailPageSize } from './types'

export const EMAIL_PAGE_SIZES: readonly EmailPageSize[] = [20, 50, 100]

export const EMPTY_EMAIL_DRAFT: EmailDraft = { subject: '', html: '', audience: 'all' }

export interface EmailTemplatePreset {
  id: string
  name: string
  icon: string
  description: string
  defaultSubject: string
  html: string
}

export const EMAIL_VARIABLES = [
  { tag: '{nombre}', label: 'Nombre del usuario', example: 'Carlos Mendoza' },
  { tag: '{empresa}', label: 'Nombre de la empresa', example: 'Minimarket San José' },
  { tag: '{plan}', label: 'Plan actual', example: 'Plan Pro' },
  { tag: '{fecha}', label: 'Fecha actual', example: '28/11/2026' },
]

export const EMAIL_TEMPLATES: EmailTemplatePreset[] = [
  {
    id: 'news',
    name: 'Novedades y Actualización',
    icon: 'rocket_launch',
    description: 'Comunica nuevas funciones y mejoras del sistema.',
    defaultSubject: '¡Nuevas funciones disponibles en tu sistema NovusPOS!',
    html: [
      '<h2 style="font-size:22px;color:#0f172a;margin:0 0 12px;font-weight:700;">¡Hola {nombre}! Te presentamos lo nuevo en NovusPOS</h2>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Nos complace anunciarte una nueva actualización diseñada para potenciar las ventas y el control diario de <strong>{empresa}</strong>.</p>',
      '<div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin:16px 0;">',
      '<h3 style="font-size:16px;color:#0067c0;margin:0 0 8px;font-weight:700;">✨ Novedades destacadas:</h3>',
      '<ul style="margin:0 0 0 18px;padding:0;color:#334155;font-size:14px;line-height:1.7;">',
      '<li><strong>Arqueo y Cierre de Caja mejorado:</strong> Visualización más clara con exportación inmediata.</li>',
      '<li><strong>Mayor rapidez en búsqueda:</strong> Filtros optimizados para catálogos con miles de productos.</li>',
      '<li><strong>Reportes financieros detallados:</strong> Nuevos gráficos para balance de utilidades.</li>',
      '</ul>',
      '</div>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:16px 0;">Tu punto de venta ya cuenta con estas mejoras sin costo adicional. Si tienes dudas o sugerencias, nuestro equipo está a tu disposición.</p>',
      '<p style="font-size:14px;color:#64748b;margin:24px 0 0;">Atentamente,<br><strong style="color:#0f172a;">Equipo de Producto NovusPOS</strong></p>',
    ].join(''),
  },
  {
    id: 'maintenance',
    name: 'Mantenimiento Programado',
    icon: 'build',
    description: 'Avisa a los clientes sobre ventanas de optimización.',
    defaultSubject: 'Aviso importante: Ventana de mantenimiento programado en NovusPOS',
    html: [
      '<h2 style="font-size:22px;color:#0f172a;margin:0 0 12px;font-weight:700;">Aviso de Mantenimiento en Servidores</h2>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Estimado(a) <strong>{nombre}</strong> ({empresa}):</p>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Con el fin de garantizar la máxima velocidad, estabilidad y seguridad en nuestra infraestructura, realizaremos una actualización de mantenimiento preventivo.</p>',
      '<blockquote style="border-left:4px solid #0067c0;background-color:#f0f9ff;padding:14px 18px;margin:16px 0;border-radius:0 8px 8px 0;">',
      '<strong style="color:#0369a1;display:block;margin-bottom:6px;">📅 Horario previsto:</strong>',
      '<span style="color:#0c4a6e;font-size:14px;">Domingo próximo de <strong>02:00 AM a 04:00 AM (hora local)</strong>.</span>',
      '</blockquote>',
      '<p style="font-size:14px;line-height:1.65;color:#334155;margin:0 0 14px;">Durante este breve periodo los servicios en la nube podrían experimentar una interrupción temporal. Tus cajas locales seguirán operando con normalidad y sincronizarán sus datos al restablecerse el enlace.</p>',
      '<p style="font-size:14px;color:#64748b;margin:24px 0 0;">Agradecemos tu confianza y comprensión,<br><strong style="color:#0f172a;">Equipo de Infraestructura NovusPOS</strong></p>',
    ].join(''),
  },
  {
    id: 'promo',
    name: 'Promoción y Renovación',
    icon: 'loyalty',
    description: 'Promociones exclusivas y ofertas de planes anuales.',
    defaultSubject: 'Beneficio exclusivo para {empresa}: 25% de descuento en tu plan',
    html: [
      '<h2 style="font-size:22px;color:#0f172a;margin:0 0 12px;font-weight:700;">Aprovecha una tarifa especial para tu negocio</h2>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Hola <strong>{nombre}</strong>, valoramos mucho tu preferencia utilizando NovusPOS en <strong>{empresa}</strong>.</p>',
      '<div style="background:linear-gradient(135deg, #eff6ff, #f0fdf4);border:1px solid #bae6fd;border-radius:12px;padding:20px;margin:20px 0;text-align:center;">',
      '<span style="font-size:12px;text-transform:uppercase;font-weight:800;letter-spacing:1px;color:#0284c7;background:#ffffff;padding:4px 12px;border-radius:20px;border:1px solid #7dd3fc;display:inline-block;margin-bottom:10px;">OFERTA LIMITADA</span>',
      '<h3 style="font-size:24px;color:#0f172a;margin:0 0 8px;font-weight:800;">25% de Descuento al Renovar Anual</h3>',
      '<p style="font-size:14px;color:#475569;margin:0 0 16px;max-width:440px;margin-left:auto;margin-right:auto;">Asegura 12 meses de servicio ininterrumpido, soporte prioritario 24/7 y respaldo diario automático con tarifa congelada.</p>',
      '</div>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:16px 0;">Para aplicar este descuento, ingresa a tu panel o contáctanos respondiendo directamente a este correo.</p>',
      '<p style="font-size:14px;color:#64748b;margin:24px 0 0;">Cordialmente,<br><strong style="color:#0f172a;">Dpto. Comercial NovusPOS</strong></p>',
    ].join(''),
  },
  {
    id: 'reminder',
    name: 'Aviso de Factura o Suscripción',
    icon: 'receipt_long',
    description: 'Recordatorio cortés de pago y datos de transferencia.',
    defaultSubject: 'Recordatorio importante sobre tu suscripción en NovusPOS',
    html: [
      '<h2 style="font-size:22px;color:#0f172a;margin:0 0 12px;font-weight:700;">Recordatorio de Suscripción</h2>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Estimado(a) <strong>{nombre}</strong>:</p>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Te recordamos que tu suscripción <strong>{plan}</strong> para <strong>{empresa}</strong> está próxima a vencer. Para evitar la interrupción de tus servicios de punto de venta, te sugerimos renovar con anticipación.</p>',
      '<div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:16px 20px;margin:18px 0;">',
      '<strong style="color:#92400e;display:block;margin-bottom:6px;">📌 ¿Cómo renovar tu plan?</strong>',
      '<ol style="margin:0 0 0 18px;padding:0;color:#78350f;font-size:14px;line-height:1.6;">',
      '<li>Inicia sesión en tu panel administrativo.</li>',
      '<li>Selecciona la opción <strong>Planes y Facturación</strong>.</li>',
      '<li>Reporta tu comprobante mediante transferencia o pago móvil.</li>',
      '</ol>',
      '</div>',
      '<p style="font-size:14px;color:#64748b;margin:24px 0 0;">Si ya realizaste tu pago, por favor haz caso omiso a este mensaje.<br><strong style="color:#0f172a;">Equipo de Facturación NovusPOS</strong></p>',
    ].join(''),
  },
  {
    id: 'welcome',
    name: 'Bienvenida Empresarial',
    icon: 'waving_hand',
    description: 'Mensaje de bienvenida y primeros pasos en la plataforma.',
    defaultSubject: '¡Bienvenido(a) a NovusPOS! Tu negocio está listo para crecer',
    html: [
      '<h2 style="font-size:22px;color:#0f172a;margin:0 0 12px;font-weight:700;">¡Te damos la bienvenida a NovusPOS!</h2>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Hola <strong>{nombre}</strong>, estamos muy entusiasmados de que <strong>{empresa}</strong> forme parte de la comunidad de negocios que confían en NovusPOS para su gestión diaria.</p>',
      '<p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">Queremos que aproveches al máximo cada herramienta desde el primer día:</p>',
      '<ul style="margin:0 0 16px 20px;padding:0;color:#334155;font-size:14px;line-height:1.7;">',
      '<li><strong>Carga tu catálogo:</strong> Importa tus productos rápidamente o escanea tus códigos de barra.</li>',
      '<li><strong>Configura tu impresora de tickets:</strong> Compatible con impresoras térmicas de 58mm y 80mm.</li>',
      '<li><strong>Asigna cajeros:</strong> Define permisos y turnos de trabajo protegidos con contraseña.</li>',
      '</ul>',
      '<p style="font-size:14px;line-height:1.65;color:#334155;">Nuestro equipo de soporte técnico está disponible para asistirte en todo lo que requieras.</p>',
      '<p style="font-size:14px;color:#64748b;margin:24px 0 0;">¡Muchos éxitos en tus ventas!<br><strong style="color:#0f172a;">El equipo de NovusPOS</strong></p>',
    ].join(''),
  },
]

export const EMAIL_TEMPLATE = EMAIL_TEMPLATES[0].html

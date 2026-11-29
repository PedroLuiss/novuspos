/** Contenido del panel de control (réplica de Stitch, copy auditado). */

export interface PanelNavItem {
  icon: string
  label: string
  href: string
  active?: boolean
}

export const panelNavItems: PanelNavItem[] = [
  { icon: 'grid_view', label: 'Panel General', href: '/panel', active: true },
  { icon: 'credit_card', label: 'Suscripción y Pagos', href: '/panel/suscripcion' },
  { icon: 'cloud_sync', label: 'Copias de Seguridad', href: '/panel/respaldos' },
  { icon: 'notifications', label: 'Notificaciones', href: '/panel/notificaciones' },
  { icon: 'headset_mic', label: 'Soporte Técnico', href: '/panel/soporte' },
  { icon: 'manage_accounts', label: 'Mi Perfil', href: '/panel/perfil' },
]

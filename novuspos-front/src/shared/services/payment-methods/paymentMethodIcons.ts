const LEGACY_ICONS: Record<string, string> = {
  // Iconos guardados antes de alinear el catálogo con la fuente Material Symbols local.
  smartphone: 'mobile',
  local_bank: 'store',
  phone_iphone: 'mobile',
  phone_android: 'mobile',
}

/** Normaliza iconos legacy para que siempre existan en la fuente Material Symbols local. */
export function resolvePaymentMethodIcon(icon: string): string {
  const value = icon.trim()
  return LEGACY_ICONS[value] ?? (value || 'payments')
}

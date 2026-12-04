export interface DesktopPreferences {
  soundOnProductAdded: boolean
  lowStockNotificationsEnabled: boolean
  superadminNotificationsEnabled: boolean
}

export const DEFAULT_DESKTOP_PREFERENCES: DesktopPreferences = {
  soundOnProductAdded: true,
  lowStockNotificationsEnabled: true,
  superadminNotificationsEnabled: true
}

export const DESKTOP_PREFERENCES_STORAGE_KEY = 'novuspos.desktop-preferences.v1'

export function isDesktopPreferences(value: unknown): value is DesktopPreferences {
  if (!value || typeof value !== 'object') return false
  const preferences = value as Partial<DesktopPreferences>
  return (
    typeof preferences.soundOnProductAdded === 'boolean' &&
    typeof preferences.lowStockNotificationsEnabled === 'boolean' &&
    typeof preferences.superadminNotificationsEnabled === 'boolean'
  )
}

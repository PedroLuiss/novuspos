import { useContext } from 'react'
import { DesktopPreferencesContext } from '../lib/desktop-preferences-context'
import type { DesktopPreferencesContextValue } from '../lib/desktop-preferences-context'

export function useDesktopPreferences(): DesktopPreferencesContextValue {
  const context = useContext(DesktopPreferencesContext)
  if (!context) {
    throw new Error('useDesktopPreferences debe usarse dentro de DesktopPreferencesProvider.')
  }
  return context
}

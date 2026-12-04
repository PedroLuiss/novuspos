import { createElement, useCallback, useMemo, useState } from 'react'
import type { PropsWithChildren } from 'react'
import {
  DEFAULT_DESKTOP_PREFERENCES,
  DESKTOP_PREFERENCES_STORAGE_KEY,
  isDesktopPreferences,
  type DesktopPreferences
} from '../../shared/lib/desktop-preferences'
import {
  DesktopPreferencesContext,
  type DesktopPreferencesContextValue
} from '../../shared/lib/desktop-preferences-context'

function readPreferences(): DesktopPreferences {
  try {
    const stored = localStorage.getItem(DESKTOP_PREFERENCES_STORAGE_KEY)
    if (!stored) return DEFAULT_DESKTOP_PREFERENCES
    const parsed: unknown = JSON.parse(stored)
    if (isDesktopPreferences(parsed)) {
      return {
        soundOnProductAdded: parsed.soundOnProductAdded,
        lowStockNotificationsEnabled: parsed.lowStockNotificationsEnabled,
        superadminNotificationsEnabled: parsed.superadminNotificationsEnabled
      }
    }
    console.warn('[settings] Preferencias locales inválidas; se usarán los valores iniciales.')
  } catch (error) {
    console.warn('[settings] No se pudieron leer las preferencias locales:', error)
  }
  return DEFAULT_DESKTOP_PREFERENCES
}

export function DesktopPreferencesProvider({ children }: PropsWithChildren): React.JSX.Element {
  const [preferences, setPreferences] = useState(readPreferences)

  const updatePreferences = useCallback((updates: Partial<DesktopPreferences>): void => {
    setPreferences((current) => {
      const next = { ...current, ...updates }
      try {
        localStorage.setItem(DESKTOP_PREFERENCES_STORAGE_KEY, JSON.stringify(next))
      } catch (error) {
        console.error('[settings] No se pudieron guardar las preferencias del escritorio:', error)
      }
      return next
    })
  }, [])

  const value = useMemo<DesktopPreferencesContextValue>(
    () => ({ preferences, updatePreferences }),
    [preferences, updatePreferences]
  )

  return createElement(DesktopPreferencesContext.Provider, { value }, children)
}

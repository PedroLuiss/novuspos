import { createContext } from 'react'
import type { DesktopPreferences } from './desktop-preferences'

export interface DesktopPreferencesContextValue {
  preferences: DesktopPreferences
  updatePreferences: (updates: Partial<DesktopPreferences>) => void
}

export const DesktopPreferencesContext = createContext<DesktopPreferencesContextValue | null>(null)

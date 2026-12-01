import { useCallback, useState } from 'react'
import { IS_DEMO_AUTH } from '@/shared/lib/env'
import { apiClient } from '@/shared/services/apiClient'
import { AUTH_ENDPOINTS } from '@/shared/services/endpoints'
import { useAuth } from './useAuth'

/**
 * Cierre de sesión del portal: revoca el token en la API y limpia la sesión
 * local. La desvinculación del escritorio conserva su respaldo en la nube.
 */
export function usePanelLogout() {
  const { logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const signOut = useCallback(async () => {
    setIsLoggingOut(true)
    try {
      if (!IS_DEMO_AUTH) await apiClient.post(AUTH_ENDPOINTS.logout)
    } catch {
      // La sesión local se cierra igual aunque el token ya no sea válido.
    } finally {
      logout()
      setIsLoggingOut(false)
    }
  }, [logout])

  return { signOut, isLoggingOut }
}

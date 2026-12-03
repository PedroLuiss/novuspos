import { useCallback, useEffect, useState } from 'react'
import type { BootstrapState } from '@shared/contracts'
import { bootstrapApi } from '../api/bootstrap.api'

/** Estado de la sesión de arranque (cuenta afiliada + licencia local). */
export function useBootstrapState(): {
  state: BootstrapState | null
  loading: boolean
  error: string | null
  reload: (showLoading?: boolean) => Promise<void>
} {
  const [state, setState] = useState<BootstrapState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (showLoading = true): Promise<void> => {
    if (showLoading) setLoading(true)
    try {
      setState(await bootstrapApi.getState())
      setError(null)
    } catch (loadError) {
      console.error('[bootstrap] No se pudo leer el estado de arranque:', loadError)
      setState(null)
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudo comprobar la suscripción de esta instalación.'
      )
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0)
    return () => window.clearTimeout(timer)
  }, [reload])

  useEffect(
    () =>
      bootstrapApi.onReauthenticationRequired(() => {
        void reload()
      }),
    [reload]
  )

  useEffect(() => {
    const refresh = (): void => {
      if (document.visibilityState === 'visible') void reload(false)
    }
    const interval = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [reload])

  return { state, loading, error, reload }
}

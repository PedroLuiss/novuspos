import { useCallback, useEffect, useState } from 'react'
import type { BootstrapState } from '@shared/contracts'
import { bootstrapApi } from '../api/bootstrap.api'

/** Estado de la sesión de arranque (cuenta afiliada + licencia local). */
export function useBootstrapState(): {
  state: BootstrapState | null
  loading: boolean
  reload: () => Promise<void>
} {
  const [state, setState] = useState<BootstrapState | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true)
    try {
      setState(await bootstrapApi.getState())
    } catch (error) {
      console.error('[bootstrap] No se pudo leer el estado de arranque:', error)
      setState({ needsBootstrap: false, account: null })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0)
    return () => window.clearTimeout(timer)
  }, [reload])

  return { state, loading, reload }
}

import { useEffect, useState } from 'react'
import { landingService } from '../services/landing/landingService'
import {
  isLandingPreview,
  readPreviewConfig,
  subscribeToLandingPreview,
} from '../services/landing/landingPreview'
import { subscribeToLandingUpdates } from '../services/landing/landingUpdates'
import type { LandingConfig } from '../services/landing/types'

/** Configuración de la landing: en `/?preview=1` sigue al editor; en público, a la API/demo. */
export function useLandingConfig() {
  const preview = isLandingPreview()
  const [config, setConfig] = useState<LandingConfig | null>(
    () => (preview ? readPreviewConfig() ?? landingService.readCached() : null),
  )
  const [isLoading, setIsLoading] = useState(!preview)
  const [error, setError] = useState<string | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)

  useEffect(() => {
    if (preview) {
      return subscribeToLandingPreview((next) => {
        setConfig(next)
        setError(null)
      })
    }

    let active = true
    let requestId = 0
    const refresh = (showLoading: boolean) => {
      const currentRequestId = ++requestId
      if (showLoading) {
        setIsLoading(true)
        setError(null)
      }
      landingService
        .list()
        .then((next) => {
          if (active && currentRequestId === requestId) setConfig(next)
        })
        .catch(() => {
          if (active && currentRequestId === requestId) {
            setConfig(null)
            setError('No pudimos cargar el contenido publicado. Comprueba tu conexión e inténtalo de nuevo.')
          }
        })
        .finally(() => {
          if (active && currentRequestId === requestId) setIsLoading(false)
        })
    }
    const unsubscribe = subscribeToLandingUpdates(() => refresh(true))
    refresh(false)
    return () => {
      active = false
      unsubscribe()
    }
  }, [preview, reloadVersion])

  const retry = () => {
    setIsLoading(true)
    setError(null)
    setReloadVersion((version) => version + 1)
  }

  return { config, isLoading, error, retry }
}

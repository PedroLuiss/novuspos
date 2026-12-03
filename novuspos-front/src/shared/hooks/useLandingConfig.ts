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
  const [config, setConfig] = useState<LandingConfig>(
    () => (preview ? readPreviewConfig() : null) ?? landingService.readCached(),
  )
  const [isLoading, setIsLoading] = useState(!preview)

  useEffect(() => {
    if (preview) return subscribeToLandingPreview(setConfig)

    let active = true
    let requestId = 0
    const refresh = () => {
      const currentRequestId = ++requestId
      landingService
        .list()
        .then((next) => { if (active && currentRequestId === requestId) setConfig(next) })
        .catch(() => { if (active && currentRequestId === requestId) setConfig(landingService.readCached()) })
        .finally(() => { if (active) setIsLoading(false) })
    }
    const unsubscribe = subscribeToLandingUpdates(refresh)
    refresh()
    return () => {
      active = false
      unsubscribe()
    }
  }, [preview])

  return { config, isLoading }
}

import { useCallback, useEffect, useState } from 'react'
import { IS_DEMO_AUTH } from '@/shared/lib/env'
import {
  createDemoDesktopDevice,
  EMPTY_DESKTOP_DEVICE,
  normalizeDesktopDevice,
  type DesktopDeviceSummary,
} from '@/shared/lib/desktop-presence'
import { apiClient } from '@/shared/services/apiClient'
import { PANEL_ENDPOINTS } from '@/shared/services/endpoints'

const POLL_INTERVAL_MS = 60_000

/** Estado del escritorio para la barra lateral; se refresca sin recargar el panel. */
export function useDesktopPresence() {
  const [device, setDevice] = useState<DesktopDeviceSummary>(
    IS_DEMO_AUTH ? createDemoDesktopDevice() : EMPTY_DESKTOP_DEVICE,
  )
  const [isLoading, setIsLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (IS_DEMO_AUTH) {
      setDevice(createDemoDesktopDevice())
      return
    }

    setIsLoading(true)
    try {
      const payload = await apiClient.get<unknown>(PANEL_ENDPOINTS.desktopDevice)
      setDevice(normalizeDesktopDevice(payload))
    } catch {
      // Sin conexión se conserva el último estado conocido.
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [refresh])

  return { device, isLoading, refresh }
}

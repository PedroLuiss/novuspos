import { useCallback, useEffect, useState } from 'react'
import type {
  DesktopNotification,
  DesktopNotificationPreferences,
  DesktopNotificationReadInput,
  DesktopNotificationsSnapshot,
  User
} from '@shared/contracts'
import type { DesktopPreferences } from '../../../shared/lib/desktop-preferences'

const EMPTY_SNAPSHOT: DesktopNotificationsSnapshot = {
  items: [],
  unreadCount: 0,
  remoteError: null
}

interface UseDesktopNotificationsResult {
  snapshot: DesktopNotificationsSnapshot
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  markRead: (input: DesktopNotificationReadInput) => Promise<void>
  markAllRead: () => Promise<void>
}

export function useDesktopNotifications(
  currentUser: User | null,
  preferences: DesktopPreferences,
  onNotification?: (notification: DesktopNotification) => void
): UseDesktopNotificationsResult {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isAdmin = currentUser?.role === 'ADMIN'

  const refresh = useCallback(async (): Promise<void> => {
    if (!isAdmin) return
    setIsLoading(true)
    setError(null)
    try {
      setSnapshot(await window.api.desktopNotifications.list())
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      setError(message)
      console.error('[desktop-notifications] No se pudo actualizar la bandeja:', reason)
    } finally {
      setIsLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    let active = true
    const notificationPreferences: DesktopNotificationPreferences = {
      lowStockEnabled: preferences.lowStockNotificationsEnabled,
      superadminEnabled: isAdmin && preferences.superadminNotificationsEnabled
    }
    const unsubscribe = window.api.desktopNotifications.onEvent((notification) => {
      if (!active || !isAdmin) return
      setSnapshot((current) => ({
        ...current,
        items: [
          notification,
          ...current.items.filter(
            (item) => item.source !== notification.source || item.id !== notification.id
          )
        ].slice(0, 50),
        unreadCount: current.unreadCount + (notification.isRead ? 0 : 1)
      }))
      onNotification?.(notification)
      void refresh()
    })

    void window.api.desktopNotifications
      .configure(notificationPreferences)
      .catch((reason: unknown) => {
        const message = reason instanceof Error ? reason.message : String(reason)
        if (active) setError(message)
        console.error('[desktop-notifications] No se pudo aplicar la configuración:', reason)
      })

    const refreshTimer = isAdmin ? window.setTimeout(() => void refresh(), 0) : null

    return () => {
      active = false
      if (refreshTimer !== null) window.clearTimeout(refreshTimer)
      unsubscribe()
      void window.api.desktopNotifications
        .configure({
          ...notificationPreferences,
          superadminEnabled: false
        })
        .catch((reason: unknown) => {
          console.error('[desktop-notifications] No se pudo cerrar la suscripción:', reason)
        })
    }
  }, [
    isAdmin,
    preferences.lowStockNotificationsEnabled,
    preferences.superadminNotificationsEnabled,
    refresh,
    onNotification
  ])

  const markRead = useCallback(async (input: DesktopNotificationReadInput): Promise<void> => {
    try {
      await window.api.desktopNotifications.markRead(input)
      setSnapshot((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.source === input.source && item.id === input.id ? { ...item, isRead: true } : item
        ),
        unreadCount: Math.max(
          0,
          current.unreadCount -
            Number(
              current.items.some(
                (item) =>
                  item.source === input.source && item.id === input.id && item.isRead === false
              )
            )
        )
      }))
      setError(null)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      setError(message)
      console.error('[desktop-notifications] No se pudo marcar el aviso como leído:', reason)
    }
  }, [])

  const markAllRead = useCallback(async (): Promise<void> => {
    try {
      await window.api.desktopNotifications.markAllRead()
      setSnapshot((current) => ({
        ...current,
        items: current.items.map((item) => ({ ...item, isRead: true })),
        unreadCount: 0
      }))
      setError(null)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      setError(message)
      console.error('[desktop-notifications] No se pudieron marcar todos los avisos:', reason)
    }
  }, [])

  return {
    snapshot: isAdmin ? snapshot : EMPTY_SNAPSHOT,
    isLoading,
    error,
    refresh,
    markRead,
    markAllRead
  }
}

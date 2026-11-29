import { useEffect } from 'react'
import { adminSessionStore } from '@/features/admin/core/lib/adminSession'
import type { AdminActivityNotification } from '@/features/admin/core/types'
import { subscribeToAdminActivityNotifications } from '../services/realtimeAdminNotifications'

/** Conecta la campana y la bandeja del dueño al canal Reverb de actividad. */
export function useRealtimeAdminNotifications(onNotification: (notification: AdminActivityNotification) => void): void {
  const token = adminSessionStore.read()?.token

  useEffect(() => {
    if (!token) return
    return subscribeToAdminActivityNotifications(onNotification)
  }, [token, onNotification])
}

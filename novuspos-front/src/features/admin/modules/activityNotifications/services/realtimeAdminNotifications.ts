import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { adminSessionStore } from '@/features/admin/core/lib/adminSession'
import type { AdminActivityNotification } from '@/features/admin/core/types'
import { API_URL, REVERB_CONFIG, REVERB_ENABLED } from '@/shared/lib/env'

type NotificationHandler = (notification: AdminActivityNotification) => void
type EventPayload = { notification?: AdminActivityNotification }

let echo: Echo<'reverb'> | null = null
let echoToken: string | null = null
let dispatch: ((payload: EventPayload) => void) | null = null
const handlers = new Set<NotificationHandler>()

function getEcho(token: string): Echo<'reverb'> {
  if (echo && echoToken === token) return echo

  echo?.disconnect()
  dispatch = null
  window.Pusher = Pusher
  echo = new Echo<'reverb'>({
    broadcaster: 'reverb',
    key: REVERB_CONFIG.key,
    wsHost: REVERB_CONFIG.host,
    wssHost: REVERB_CONFIG.host,
    wsPort: REVERB_CONFIG.port,
    wssPort: REVERB_CONFIG.port,
    forceTLS: REVERB_CONFIG.scheme === 'https',
    disableStats: true,
    enabledTransports: REVERB_CONFIG.scheme === 'https' ? ['wss'] : ['ws'],
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  })
  echoToken = token
  return echo
}

/** Suscribe al super admin al canal privado de actividad; sin sondeo periódico. */
export function subscribeToAdminActivityNotifications(handler: NotificationHandler): () => void {
  if (!REVERB_ENABLED) return () => {}

  const token = adminSessionStore.read()?.token
  if (!token) return () => {}

  const client = getEcho(token)
  if (!dispatch) {
    dispatch = (payload: EventPayload) => {
      if (!payload?.notification) return
      handlers.forEach((listener) => listener(payload.notification as AdminActivityNotification))
    }
    client.private('admin-notifications').listen('.admin.notification.created', dispatch)
  }

  handlers.add(handler)

  return () => {
    handlers.delete(handler)
    if (handlers.size > 0 || !dispatch) return
    client.private('admin-notifications').stopListening('.admin.notification.created', dispatch)
    client.leaveChannel('admin-notifications')
    dispatch = null
  }
}

declare global {
  interface Window {
    Pusher: typeof Pusher
  }
}

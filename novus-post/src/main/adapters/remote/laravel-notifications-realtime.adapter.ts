import Pusher from 'pusher-js'
import type { DesktopNotification } from '@shared/contracts'
import { API_CONFIG } from '@shared/config/api.config'
import type { NotificationsRealtimePort } from '../../ports/desktop-notification.repository'

interface BroadcastNotification {
  id: string | number
  title: string
  description: string
  type?: string
  createdAt?: string
  isRead?: boolean
}

interface BroadcastPayload {
  notification?: BroadcastNotification
}

export class LaravelNotificationsRealtimeAdapter implements NotificationsRealtimePort {
  private client: Pusher | null = null
  private channels: string[] = []
  private token: string | null = null
  private rejectedToken: string | null = null

  constructor(private readonly onTokenRejected: (token: string) => void) {}

  connect(
    token: string,
    userId: string,
    onNotification: (notification: DesktopNotification) => void
  ): void {
    if (this.client && this.token === token) return
    this.disconnect()

    const authEndpoint = `${API_CONFIG.baseUrl}/broadcasting/auth`
    this.client = new Pusher(API_CONFIG.realtime.key, {
      cluster: 'mt1',
      wsHost: API_CONFIG.realtime.host,
      wsPort: API_CONFIG.realtime.port,
      wssPort: API_CONFIG.realtime.port,
      forceTLS: API_CONFIG.realtime.scheme === 'https',
      enabledTransports: ['ws', 'wss'],
      disableStats: true,
      channelAuthorization: {
        endpoint: authEndpoint,
        transport: 'ajax',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      }
    })
    this.token = token
    this.channels = ['private-notifications.all', `private-notifications.${userId}`]

    for (const channelName of this.channels) {
      const channel = this.client.subscribe(channelName)
      channel.bind('notification.created', (payload: BroadcastPayload) => {
        if (!payload.notification) return
        const notification = payload.notification
        onNotification({
          id: String(notification.id),
          source: 'superadmin',
          title: notification.title,
          description: notification.description,
          type: notification.type ?? 'info',
          createdAt: notification.createdAt ?? new Date().toISOString(),
          isRead: false
        })
      })
      channel.bind('pusher:subscription_error', (error: { status?: number }) => {
        console.warn(
          `[desktop-notifications] Falló la suscripción Reverb (${error.status ?? 'sin estado'}).`
        )
        if (error.status === 401 && this.token && this.rejectedToken !== this.token) {
          this.rejectedToken = this.token
          this.onTokenRejected(this.token)
        }
      })
    }
    this.client.connection.bind('error', () => {
      console.warn('[desktop-notifications] Se perdió la conexión en tiempo real con Reverb.')
    })
  }

  disconnect(): void {
    if (!this.client) return
    for (const channel of this.channels) this.client.unsubscribe(channel)
    this.client.disconnect()
    this.client = null
    this.channels = []
    this.token = null
  }
}

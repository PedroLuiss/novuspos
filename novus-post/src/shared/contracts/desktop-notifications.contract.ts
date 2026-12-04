export type DesktopNotificationSource = 'stock' | 'superadmin'

export interface DesktopNotification {
  id: string
  source: DesktopNotificationSource
  title: string
  description: string
  type: string
  createdAt: string
  isRead: boolean
}

export type DesktopNotificationEvent = DesktopNotification

export interface DesktopNotificationPreferences {
  lowStockEnabled: boolean
  superadminEnabled: boolean
}

export interface DesktopNotificationsSnapshot {
  items: DesktopNotification[]
  unreadCount: number
  remoteError: string | null
}

export interface DesktopNotificationReadInput {
  source: DesktopNotificationSource
  id: string
}

export interface DesktopNotificationsApi {
  configure(preferences: DesktopNotificationPreferences): Promise<void>
  list(): Promise<DesktopNotificationsSnapshot>
  markRead(input: DesktopNotificationReadInput): Promise<void>
  markAllRead(): Promise<void>
  onEvent(callback: (notification: DesktopNotificationEvent) => void): () => void
}

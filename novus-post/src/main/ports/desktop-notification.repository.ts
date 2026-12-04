import type { DesktopNotification } from '@shared/contracts'

export interface PanelNotificationsPort {
  list(token: string): Promise<{ items: DesktopNotification[]; unreadCount: number }>
  markRead(token: string, ids: string[]): Promise<void>
  markAllRead(token: string): Promise<void>
}

export interface NotificationsRealtimePort {
  connect(
    token: string,
    userId: string,
    onNotification: (notification: DesktopNotification) => void
  ): void
  disconnect(): void
}

export type DesktopNotificationPublisher = (notification: DesktopNotification) => void

export interface LowStockProduct {
  id: string
  name: string
  unit: string
  stock: number
  minStock: number
}

export interface DesktopNotificationRepository {
  listLocal(limit: number): DesktopNotification[]
  countLocalUnread(): number
  recordLowStockTransitions(
    products: LowStockProduct[],
    options: { enabled: boolean; notifyExistingLowStock: boolean }
  ): DesktopNotification[]
  markLocalRead(id: string): void
  markAllLocalRead(): void
}

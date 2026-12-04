import type {
  DesktopNotification,
  DesktopNotificationPreferences,
  DesktopNotificationReadInput,
  DesktopNotificationsSnapshot,
  User
} from '@shared/contracts'
import type { ProductRepository } from '../../ports/product.repository'
import type {
  DesktopNotificationRepository,
  DesktopNotificationPublisher,
  LowStockProduct
} from '../../ports/desktop-notification.repository'
import type {
  NotificationsRealtimePort,
  PanelNotificationsPort
} from '../../ports/desktop-notification.repository'
import type { DeviceAccount, DeviceAccountRepository } from '../../ports/device-account.repository'
import type { AuthService } from '../auth/auth.service'

const EMPTY_PREFERENCES: DesktopNotificationPreferences = {
  lowStockEnabled: true,
  superadminEnabled: true
}

export class DesktopNotificationsService {
  private preferences = EMPTY_PREFERENCES

  constructor(
    private readonly products: ProductRepository,
    private readonly notifications: DesktopNotificationRepository,
    private readonly accounts: DeviceAccountRepository,
    private readonly auth: AuthService,
    private readonly panel: PanelNotificationsPort,
    private readonly realtime: NotificationsRealtimePort,
    private readonly publish: DesktopNotificationPublisher
  ) {}

  configure(preferences: DesktopNotificationPreferences): void {
    const notifyExistingLowStock = preferences.lowStockEnabled && !this.preferences.lowStockEnabled
    this.preferences = { ...preferences }
    this.checkLowStock(notifyExistingLowStock)

    if (preferences.superadminEnabled && this.currentUser()?.role === 'ADMIN') {
      this.connectRealtime()
    } else {
      this.realtime.disconnect()
    }
  }

  checkLowStock(notifyExistingLowStock = false): void {
    if (this.getActiveAccount()?.nodeRole === 'satellite') return

    const lowStockProducts: LowStockProduct[] = this.products.findLowStock().map((product) => ({
      id: product.id,
      name: product.name,
      unit: product.unit,
      stock: product.stock,
      minStock: product.minStock
    }))

    const created = this.notifications.recordLowStockTransitions(lowStockProducts, {
      enabled: this.preferences.lowStockEnabled,
      notifyExistingLowStock
    })
    for (const notification of created) this.publish(notification)
  }

  async list(): Promise<DesktopNotificationsSnapshot> {
    this.requireAdmin()
    const localItems = this.notifications.listLocal(50)
    const localUnreadCount = this.notifications.countLocalUnread()
    const account = this.getActiveAccount()

    let remoteItems: DesktopNotification[] = []
    let remoteUnreadCount = 0
    let remoteError: string | null = null

    if (this.preferences.superadminEnabled && account?.token) {
      try {
        const remote = await this.panel.list(account.token)
        remoteItems = remote.items
        remoteUnreadCount = remote.unreadCount
      } catch (error) {
        remoteError = error instanceof Error ? error.message : 'No se pudieron cargar los avisos.'
        console.warn(
          '[desktop-notifications] No se pudieron cargar avisos de la cuenta afiliada:',
          error
        )
      }
    }

    return {
      items: [...localItems, ...remoteItems]
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, 50),
      unreadCount: localUnreadCount + remoteUnreadCount,
      remoteError
    }
  }

  async markRead(input: DesktopNotificationReadInput): Promise<void> {
    this.requireAdmin()
    if (input.source === 'stock') {
      this.notifications.markLocalRead(input.id)
      return
    }
    if (input.source !== 'superadmin') {
      throw new Error('El origen del aviso no es válido.')
    }

    const account = this.getActiveAccount()
    if (!account?.token)
      throw new Error('No hay una cuenta afiliada activa para actualizar el aviso.')
    await this.panel.markRead(account.token, [input.id])
  }

  async markAllRead(): Promise<void> {
    this.requireAdmin()
    if (this.preferences.superadminEnabled) {
      const account = this.getActiveAccount()
      if (account?.token) await this.panel.markAllRead(account.token)
    }
    this.notifications.markAllLocalRead()
  }

  private currentUser(): User | null {
    return this.auth.getSessionUser()
  }

  private requireAdmin(): void {
    if (this.currentUser()?.role !== 'ADMIN') {
      throw new Error(
        'La bandeja de notificaciones está disponible solo para el Administrador local.'
      )
    }
  }

  private getActiveAccount(): DeviceAccount | null {
    const config = this.accounts.load()
    return config.accounts.find((account) => account.id === config.activeAccountId) ?? null
  }

  private connectRealtime(): void {
    const account = this.getActiveAccount()
    if (!account?.token) {
      this.realtime.disconnect()
      return
    }
    this.realtime.connect(account.token, account.id, (notification) => this.publish(notification))
  }
}

import type { DesktopNotification } from '@shared/contracts'
import { API_CONFIG } from '@shared/config/api.config'
import type { PanelNotificationsPort } from '../../ports/desktop-notification.repository'

interface LaravelNotification {
  id: string | number
  title: string
  description: string
  type?: string
  createdAt?: string
  isRead?: boolean
}

interface LaravelNotificationPage {
  items?: LaravelNotification[]
  unreadCount?: number
}

export class LaravelPanelNotificationsAdapter implements PanelNotificationsPort {
  constructor(private readonly onTokenRejected: (token: string) => void) {}

  async list(token: string): Promise<{ items: DesktopNotification[]; unreadCount: number }> {
    const query = new URLSearchParams({ page: '1', pageSize: '50', status: 'all' })
    const response = await this.request<LaravelNotificationPage>(
      `${API_CONFIG.endpoints.panelNotifications}?${query.toString()}`,
      token
    )
    return {
      items: (response.items ?? []).map((item) => this.toDesktopNotification(item)),
      unreadCount: response.unreadCount ?? 0
    }
  }

  async markRead(token: string, ids: string[]): Promise<void> {
    const numericIds = ids.filter((id) => /^\d+$/.test(id)).map(Number)
    if (numericIds.length !== ids.length) {
      throw new Error('El identificador del aviso remoto no es válido.')
    }
    await this.request(API_CONFIG.endpoints.panelNotificationsMarkRead, token, {
      method: 'POST',
      body: JSON.stringify({ ids: numericIds })
    })
  }

  async markAllRead(token: string): Promise<void> {
    await this.request(API_CONFIG.endpoints.panelNotificationsMarkRead, token, {
      method: 'POST',
      body: JSON.stringify({ all: true })
    })
  }

  private async request<T = Record<string, unknown>>(
    endpoint: string,
    token: string,
    init: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs)
    try {
      const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...init.headers
        }
      })
      if (response.status === 401) {
        this.onTokenRejected(token)
        throw new Error(
          'Token rechazado por la API; vuelva a iniciar sesión con la cuenta afiliada.'
        )
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(
          body?.message ?? `La API respondió HTTP ${response.status} al consultar avisos.`
        )
      }
      return (await response.json()) as T
    } finally {
      clearTimeout(timeout)
    }
  }

  private toDesktopNotification(item: LaravelNotification): DesktopNotification {
    return {
      id: String(item.id),
      source: 'superadmin',
      title: item.title,
      description: item.description,
      type: item.type ?? 'info',
      createdAt: item.createdAt ?? new Date().toISOString(),
      isRead: item.isRead ?? false
    }
  }
}

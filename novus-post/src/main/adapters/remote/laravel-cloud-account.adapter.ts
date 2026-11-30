import { openAsBlob } from 'node:fs'
import { API_CONFIG } from '@shared/config/api.config'
import type {
  CloudAccountPort,
  CloudIdentity,
  CloudOverview,
  CloudResult
} from '../../ports/cloud-account.port'

interface LaravelLoginResponse {
  token?: string
  user?: {
    id?: string | number
    name?: string
    email?: string
    organizationName?: string
    organization_name?: string
  }
  message?: string
}

interface LaravelOverviewResponse {
  organizationName?: string
  planName?: string
  subscriptionStatus?: string
  dueAt?: string | null
  activationKey?: string
  activationKeyRenewsAt?: string | null
  lastBackupAt?: string | null
}

/** Adaptador HTTP de la cuenta de la landing. Laravel responde JSON plano (sin envelope `data`). */
export class LaravelCloudAccountAdapter implements CloudAccountPort {
  private readonly baseUrl = API_CONFIG.baseUrl.replace(/\/+$/, '')

  async login(email: string, password: string): Promise<CloudResult<CloudIdentity>> {
    const result = await this.request<LaravelLoginResponse>(API_CONFIG.endpoints.login, {
      method: 'POST',
      body: { email, password, device_name: 'NovusPOS-Windows-App' }
    })
    if (!result.ok) return result

    const payload = result.data
    if (!payload.token || !payload.user?.email) {
      return { ok: false, error: 'La API no devolvió un token de acceso válido.' }
    }

    return {
      ok: true,
      data: {
        token: payload.token,
        id: String(payload.user.id ?? payload.user.email),
        email: payload.user.email.trim().toLowerCase(),
        name: payload.user.name ?? payload.user.email.split('@')[0],
        organizationName:
          payload.user.organizationName ?? payload.user.organization_name ?? payload.user.name ?? ''
      }
    }
  }

  async getOverview(token: string): Promise<CloudResult<CloudOverview>> {
    const result = await this.request<LaravelOverviewResponse>(API_CONFIG.endpoints.panelOverview, {
      method: 'GET',
      token
    })
    if (!result.ok) return result

    const payload = result.data
    if (!payload.activationKey) {
      return { ok: false, error: 'La cuenta no tiene una clave de activación disponible.' }
    }

    return {
      ok: true,
      data: {
        organizationName: payload.organizationName ?? '',
        planName: payload.planName ?? 'NovusPOS',
        subscriptionStatus: payload.subscriptionStatus ?? 'inactive',
        dueAt: payload.dueAt ?? null,
        activationKey: payload.activationKey,
        activationKeyRenewsAt: payload.activationKeyRenewsAt ?? null,
        lastBackupAt: payload.lastBackupAt ?? null
      }
    }
  }

  async uploadBackup(
    token: string,
    backup: { fileName: string; createdAt: string; sha256?: string },
    filePath: string
  ): Promise<void> {
    const databaseFile = await openAsBlob(filePath, { type: 'application/vnd.sqlite3' })
    const form = new FormData()
    form.append('database', databaseFile, backup.fileName)
    form.append('created_at', backup.createdAt)
    form.append('sha256', backup.sha256 ?? '')
    form.append('source', 'novuspos-desktop-bootstrap')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 120_000)
    try {
      const response = await fetch(`${this.baseUrl}${API_CONFIG.endpoints.backups}`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        body: form,
        signal: controller.signal
      })
      if (!response.ok) {
        throw new Error(`Laravel respondió con HTTP ${response.status} al subir el respaldo.`)
      }
    } finally {
      clearTimeout(timer)
    }
  }

  private async request<T>(
    endpoint: string,
    options: { method: 'GET' | 'POST'; body?: unknown; token?: string }
  ): Promise<CloudResult<T>> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Client-Platform': 'NovusPOS-Desktop'
    }
    if (options.token) headers.Authorization = `Bearer ${options.token}`

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs)
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method: options.method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      })
      const json = (await response.json().catch(() => null)) as
        | (T & {
            message?: string
            errors?: Record<string, string[]>
          })
        | null

      if (!response.ok) {
        const firstError = json?.errors ? Object.values(json.errors)[0]?.[0] : undefined
        return {
          ok: false,
          error: firstError ?? json?.message ?? `Error HTTP ${response.status} de la API.`,
          isNetworkError: false
        }
      }
      if (!json) return { ok: false, error: 'La API devolvió una respuesta vacía.' }
      return { ok: true, data: json }
    } catch (error) {
      const err = error as Error
      const isNetworkError =
        err.name === 'AbortError' || /fetch failed|ECONNREFUSED/i.test(err.message)
      return {
        ok: false,
        error: isNetworkError
          ? 'No hay conexión con la API de NovusPOS. Conéctese a internet para continuar.'
          : `Error de red: ${err.message}`,
        isNetworkError
      }
    } finally {
      clearTimeout(timer)
    }
  }
}

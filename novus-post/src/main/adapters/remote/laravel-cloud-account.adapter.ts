import { createHash } from 'node:crypto'
import { createReadStream, mkdirSync } from 'node:fs'
import { openAsBlob } from 'node:fs'
import { createWriteStream } from 'node:fs'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { API_CONFIG } from '@shared/config/api.config'
import type {
  CloudAccountPort,
  CloudBackupInfo,
  CloudDownloadedBackup,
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
  activationKey?: string | null
  activationKeyRenewsAt?: string | null
  lastBackupAt?: string | null
}

interface LaravelLanDevicesResponse {
  addresses?: unknown
}

interface LaravelBackupResponse {
  id?: string
  createdAt?: string
  sizeBytes?: number
  sha256?: string | null
  checksum?: string | null
  source?: string
}

/** Adaptador HTTP de la cuenta de la landing. Laravel responde JSON plano (sin envelope `data`). */
export class LaravelCloudAccountAdapter implements CloudAccountPort {
  private readonly baseUrl = API_CONFIG.baseUrl.replace(/\/+$/, '')

  constructor(private readonly onTokenRejected?: (token: string) => void) {}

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
    const subscriptionStatus = payload.subscriptionStatus ?? 'inactive'
    if (!payload.activationKey && subscriptionStatus === 'pending_review') {
      return {
        ok: false,
        error: 'El pago está en revisión, pero Laravel no devolvió la KEY provisional.'
      }
    }
    if (!payload.activationKey && subscriptionStatus === 'active') {
      return { ok: false, error: 'La suscripción activa no tiene una KEY disponible en Laravel.' }
    }

    return {
      ok: true,
      data: {
        organizationName: payload.organizationName ?? '',
        planName: payload.planName ?? 'NovusPOS',
        subscriptionStatus,
        dueAt: payload.dueAt ?? null,
        activationKey: payload.activationKey ?? null,
        activationKeyRenewsAt: payload.activationKeyRenewsAt ?? null,
        lastBackupAt: payload.lastBackupAt ?? null
      }
    }
  }

  async getOnlineDesktopAddresses(token: string): Promise<CloudResult<string[]>> {
    const result = await this.request<LaravelLanDevicesResponse>(
      API_CONFIG.endpoints.panelDesktopDevicesLan,
      { method: 'GET', token }
    )
    if (!result.ok) return result
    if (
      !Array.isArray(result.data.addresses) ||
      result.data.addresses.some((address) => typeof address !== 'string')
    ) {
      return { ok: false, error: 'La API devolvió direcciones LAN con un formato no válido.' }
    }
    return { ok: true, data: result.data.addresses }
  }

  async getLatestBackup(token: string): Promise<CloudResult<CloudBackupInfo | null>> {
    const result = await this.request<LaravelBackupResponse | null>(
      API_CONFIG.endpoints.backupsLatest,
      { method: 'GET', token, allowNull: true }
    )
    if (!result.ok) return result
    if (result.data === null) return { ok: true, data: null }

    const data = result.data
    if (!data.createdAt && !data.id && !data.sizeBytes) return { ok: true, data: null }
    return {
      ok: true,
      data: {
        createdAt: data.createdAt ?? new Date().toISOString(),
        sizeBytes: Number(data.sizeBytes ?? 0),
        sha256: data.sha256 ?? data.checksum ?? null,
        source: data.source
      }
    }
  }

  async downloadBackup(
    token: string,
    destinationPath: string,
    expectedSha256?: string | null
  ): Promise<CloudResult<CloudDownloadedBackup>> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 120_000)
    try {
      const response = await fetch(`${this.baseUrl}${API_CONFIG.endpoints.backupsDownload}`, {
        method: 'GET',
        headers: {
          Accept: 'application/vnd.sqlite3',
          Authorization: `Bearer ${token}`,
          'X-Client-Platform': 'NovusPOS-Desktop'
        },
        signal: controller.signal
      })

      if (response.status === 404) {
        return { ok: false, error: 'La cuenta aún no tiene un respaldo en la nube.' }
      }
      if (response.status === 401) this.onTokenRejected?.(token)
      if (!response.ok || !response.body) {
        return {
          ok: false,
          error: `La API respondió HTTP ${response.status} al descargar el respaldo.`,
          authRejected: response.status === 401
        }
      }

      mkdirSync(dirname(destinationPath), { recursive: true })
      await pipeline(
        Readable.fromWeb(response.body as unknown as import('node:stream/web').ReadableStream),
        createWriteStream(destinationPath)
      )

      const sha256 = await this.hashFile(destinationPath)
      if (
        expectedSha256 &&
        expectedSha256.trim() &&
        sha256 !== expectedSha256.trim().toLowerCase()
      ) {
        return {
          ok: false,
          error: 'El respaldo descargado no coincide con el hash registrado en la API.'
        }
      }

      return {
        ok: true,
        data: {
          filePath: destinationPath,
          fileName: 'backup.sqlite',
          createdAt: new Date().toISOString(),
          sha256
        }
      }
    } catch (error) {
      const err = error as Error
      const isNetworkError =
        err.name === 'AbortError' || /fetch failed|ECONNREFUSED/i.test(err.message)
      return {
        ok: false,
        error: isNetworkError
          ? 'No hay conexión con la API de NovusPOS. Conéctese a internet para descargar el respaldo.'
          : `Error al descargar el respaldo: ${err.message}`,
        isNetworkError
      }
    } finally {
      clearTimeout(timer)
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
        if (response.status === 401) this.onTokenRejected?.(token)
        throw new Error(`Laravel respondió con HTTP ${response.status} al subir el respaldo.`)
      }
    } finally {
      clearTimeout(timer)
    }
  }

  private hashFile(filePath: string): Promise<string> {
    return new Promise((resolveHash, reject) => {
      const hash = createHash('sha256')
      const stream = createReadStream(filePath)
      stream.on('error', reject)
      stream.on('data', (chunk: string | Buffer) => hash.update(chunk))
      stream.on('end', () => resolveHash(hash.digest('hex')))
    })
  }

  private async request<T>(
    endpoint: string,
    options: { method: 'GET' | 'POST'; body?: unknown; token?: string; allowNull?: boolean }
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
        if (response.status === 401 && options.token) {
          this.onTokenRejected?.(options.token)
        }
        return {
          ok: false,
          error: firstError ?? json?.message ?? `Error HTTP ${response.status} de la API.`,
          isNetworkError: false,
          authRejected: response.status === 401 && Boolean(options.token)
        }
      }
      if (json === null && options.allowNull) return { ok: true, data: null as T }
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

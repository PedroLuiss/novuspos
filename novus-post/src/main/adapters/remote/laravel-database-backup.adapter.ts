import { openAsBlob } from 'node:fs'
import type { DatabaseBackup } from '@shared/contracts'
import type { BackupUploadPort } from '../../ports/database-maintenance.repository'
import { API_CONFIG } from '@shared/config/api.config'

const REQUEST_TIMEOUT_MS = 120_000

export class LaravelDatabaseBackupAdapter implements BackupUploadPort {
  private authToken: string | null = null

  constructor(private readonly onTokenRejected?: (token: string) => void) {}

  setAuthToken(token: string): void {
    this.authToken = token
  }

  clearAuthToken(): void {
    this.authToken = null
  }

  isConfigured(): boolean {
    return this.authToken !== null && this.authToken.length > 0
  }

  async upload(backup: DatabaseBackup, filePath: string): Promise<void> {
    const token = this.authToken
    if (!token) {
      throw new Error('No hay token de autenticación. El usuario debe iniciar sesión primero.')
    }

    if (!backup.sha256) {
      throw new Error('El respaldo no tiene un hash de integridad calculado.')
    }

    const endpoint = API_CONFIG.endpoints.backups
    const baseUrl = API_CONFIG.baseUrl
    const url = `${baseUrl}${endpoint}`

    const databaseFile = await openAsBlob(filePath, { type: 'application/vnd.sqlite3' })
    if (!databaseFile) throw new Error('No se pudo abrir el archivo de respaldo.')

    const form = new FormData()
    form.append('database', databaseFile, backup.fileName)
    form.append('created_at', backup.createdAt)
    form.append('sha256', backup.sha256)
    form.append('source', 'novuspos-desktop')

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: form,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    })

    if (!response.ok) {
      if (response.status === 401) this.onTokenRejected?.(token)
      const errorText = await response.text()
      throw new Error(`Error al subir backup: ${response.status} - ${errorText}`)
    }
  }
}

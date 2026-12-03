import { API_CONFIG } from '@shared/config/api.config'
import type { DatabaseBackup } from '@shared/contracts'

const REQUEST_TIMEOUT_MS = 120_000

export interface BackupDownloadPort {
  isConfigured(): boolean
  setAuthToken(token: string): void
  clearAuthToken(): void
  downloadLatest(): Promise<{ filePath: string; backup: DatabaseBackup }>
}

export class LaravelBackupDownloadAdapter implements BackupDownloadPort {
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

  async downloadLatest(): Promise<{ filePath: string; backup: DatabaseBackup }> {
    const token = this.authToken
    if (!token) {
      throw new Error('No hay token de autenticación. El usuario debe iniciar sesión primero.')
    }

    const endpoint = API_CONFIG.endpoints.backupsDownload
    const baseUrl = API_CONFIG.baseUrl.replace(/\/+$/, '')
    const url = `${baseUrl}${endpoint}`

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.sqlite3',
        Authorization: `Bearer ${token}`
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    })

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('No hay backups disponibles en la nube para este usuario.')
      }
      if (response.status === 401) this.onTokenRejected?.(token)
      const errorText = await response.text()
      throw new Error(`Error al descargar backup: ${response.status} - ${errorText}`)
    }

    // Obtener el nombre del archivo del header Content-Disposition
    const contentDisposition = response.headers.get('Content-Disposition')
    let fileName = 'backup.sqlite'

    if (contentDisposition) {
      const match = contentDisposition.match(/filename="(.+?)"/)
      if (match) {
        fileName = match[1]
      }
    }

    // Crear un blob con los datos
    const blob = await response.blob()

    // Convertir blob a buffer
    const buffer = await blob.arrayBuffer()

    // Guardar el archivo temporalmente
    const fs = await import('node:fs')
    const path = await import('node:path')
    const os = await import('node:os')

    const tempDir = os.tmpdir()
    const tempFilePath = path.join(tempDir, `novuspos-backup-${Date.now()}.sqlite`)

    fs.writeFileSync(tempFilePath, Buffer.from(buffer))

    // Obtener información del backup
    const backupInfo: DatabaseBackup = {
      fileName,
      createdAt: new Date().toISOString(),
      sizeBytes: buffer.byteLength,
      sha256: await this.calculateSHA256(Buffer.from(buffer)),
      remoteStatus: 'downloaded',
      remoteMessage: 'Backup descargado desde la nube'
    }

    return {
      filePath: tempFilePath,
      backup: backupInfo
    }
  }

  private async calculateSHA256(buffer: Buffer): Promise<string> {
    const crypto = await import('node:crypto')
    return crypto.createHash('sha256').update(buffer).digest('hex')
  }
}

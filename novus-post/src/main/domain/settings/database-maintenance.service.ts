import type { DatabaseBackup, DatabaseStatus } from '@shared/contracts'
import type {
  BackupUploadPort,
  DatabaseMaintenanceRepository
} from '../../ports/database-maintenance.repository'
import type { AuthService } from '../auth/auth.service'
import { LaravelDatabaseBackupAdapter } from '../../adapters/remote/laravel-database-backup.adapter'
import type { BackupDownloadPort } from '../../adapters/remote/laravel-backup-download.adapter'

/**
 * Mantenimiento de la base local: respaldos, integridad, optimización y
 * restauración. Los adaptadores remotos usan el token de la cuenta afiliada,
 * inyectado por el composition root desde `novuspos-device.json`.
 */
export class DatabaseMaintenanceService {
  private downloader: BackupDownloadPort | null = null

  constructor(
    private readonly repository: DatabaseMaintenanceRepository,
    private readonly uploader: BackupUploadPort,
    private readonly auth: AuthService
  ) {}

  setDownloader(downloader: BackupDownloadPort): void {
    this.downloader = downloader
  }

  setUploadToken(token: string): void {
    if (this.uploader instanceof LaravelDatabaseBackupAdapter) {
      this.uploader.setAuthToken(token)
    }
  }

  setDownloadToken(token: string): void {
    if (this.downloader) {
      this.downloader.setAuthToken(token)
    }
  }

  getStatus(): DatabaseStatus {
    this.requireAdmin()
    return this.repository.getStatus()
  }

  listBackups(): Promise<DatabaseBackup[]> {
    this.requireAdmin()
    return this.repository.listBackups()
  }

  async createBackup(): Promise<DatabaseBackup> {
    this.requireAdmin()

    if (!this.uploader.isConfigured()) {
      const backup = await this.repository.createBackup()
      return {
        ...backup,
        remoteStatus: 'not-configured',
        remoteMessage:
          'El respaldo local está listo. No hay una cuenta afiliada con token remoto activo.'
      }
    }

    const backup = await this.repository.createBackup()
    try {
      await this.uploader.upload(backup, this.repository.getBackupPath(backup.fileName))
      return { ...backup, remoteStatus: 'uploaded', remoteMessage: 'Respaldo enviado a la nube.' }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return {
        ...backup,
        remoteStatus: 'failed',
        remoteMessage: `El respaldo local está listo, pero falló el envío a la nube: ${message}`
      }
    }
  }

  async exportLatestBackup(destinationPath: string): Promise<void> {
    this.requireAdmin()
    if (!destinationPath.trim()) throw new Error('Seleccione dónde guardar la copia.')
    await this.repository.exportLatestBackup(destinationPath)
  }

  verifyIntegrity(): DatabaseStatus {
    this.requireAdmin()
    return this.repository.verifyIntegrity()
  }

  async optimize(): Promise<DatabaseStatus> {
    this.requireAdmin()
    await this.repository.createBackup()
    return this.repository.optimize()
  }

  async restoreBackup(sourcePath: string): Promise<void> {
    this.requireAdmin()
    if (!sourcePath.trim()) throw new Error('Seleccione un archivo de respaldo.')
    await this.repository.restoreBackup(sourcePath)
  }

  async downloadCloudBackup(): Promise<DatabaseBackup> {
    this.requireAdmin()

    if (!this.downloader) {
      throw new Error('El servicio de descarga de backups no está configurado.')
    }
    if (!this.downloader.isConfigured()) {
      throw new Error(
        'No hay token de la cuenta afiliada. Inicie sesión con la cuenta de la landing.'
      )
    }

    const { filePath, backup } = await this.downloader.downloadLatest()
    try {
      await this.repository.restoreBackup(filePath)
      return {
        ...backup,
        remoteStatus: 'restored',
        remoteMessage: 'Respaldo descargado y restaurado desde la nube.'
      }
    } finally {
      const { rm } = await import('node:fs/promises')
      await rm(filePath, { force: true })
    }
  }

  private requireAdmin(): void {
    const user = this.auth.getSessionUser()
    if (!user) throw new Error('Debe iniciar sesión para administrar la base de datos.')
    if (user.role !== 'ADMIN') {
      throw new Error('Acceso denegado: solo el Administrador puede administrar la base de datos.')
    }
  }
}

import type { DeviceAccount } from './device-account.repository'

export interface LocalBackupInfo {
  fileName: string
  createdAt: string
  sha256?: string
  filePath: string
}

/** Operaciones del entorno Electron que el dominio de arranque no debe conocer. */
export interface BootstrapEnvironmentPort {
  createAccountBackup(account: DeviceAccount): Promise<LocalBackupInfo>
  /** Genera una copia de una SQLite específica (aún no seleccionada como activa). */
  createBackupForDatabase(dbPath: string): Promise<LocalBackupInfo>
  /** Ruta local donde se guarda el respaldo remoto descargado de la cuenta. */
  getCloudBackupPath(dbPath: string): string
  /** Restaura un respaldo validado dentro de la SQLite de la cuenta. */
  restoreAccountBackup(dbPath: string, sourcePath: string): Promise<void>
  /** Elimina de forma segura la base y respaldos locales de una cuenta. */
  removeAccountDatabase(dbPath: string): void
  /**
   * Cierra la conexión actual, apunta el proceso al SQLite indicado (o a la base
   * por defecto si es `null`) y reconstruye los handlers IPC. La recarga se puede
   * omitir cuando el renderer debe completar una transición autenticada.
   */
  switchAccountDatabase(dbPath: string | null, reloadWindow?: boolean): void
}

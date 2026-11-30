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
  /**
   * Cierra la conexión actual, apunta el proceso al SQLite indicado (o a la base
   * por defecto si es `null`), reconstruye los handlers IPC y recarga la ventana.
   */
  switchAccountDatabase(dbPath: string | null): void
}

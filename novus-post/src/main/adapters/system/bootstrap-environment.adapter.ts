import { BrowserWindow } from 'electron'
import { dirname, join } from 'node:path'
import { LATEST_MIGRATION_VERSION } from '../persistence/sqlite/migrations'
import { SqliteDatabaseMaintenanceRepository } from '../persistence/sqlite/database-maintenance.sqlite'
import { closeDatabase, getDatabase, getDatabaseFilePath } from '../persistence/sqlite/database'
import type { DeviceAccount } from '../../ports/device-account.repository'
import type {
  BootstrapEnvironmentPort,
  LocalBackupInfo
} from '../../ports/bootstrap-environment.port'

/**
 * Implementación Electron/SQLite de las operaciones de entorno del arranque.
 * El cambio de cuenta ocurre dentro del mismo proceso para no depender del
 * servidor de desarrollo ni de un relanzamiento del ejecutable.
 */
export class BootstrapEnvironmentAdapter implements BootstrapEnvironmentPort {
  constructor(private readonly rebuildHandlers: () => void) {}

  async createAccountBackup(account: DeviceAccount): Promise<LocalBackupInfo> {
    const backupDirectory = join(dirname(account.dbPath), 'backups')
    const repository = new SqliteDatabaseMaintenanceRepository(
      getDatabase(),
      backupDirectory,
      LATEST_MIGRATION_VERSION,
      getDatabaseFilePath(),
      closeDatabase
    )
    const backup = await repository.createBackup()
    return {
      fileName: backup.fileName,
      createdAt: backup.createdAt,
      sha256: backup.sha256,
      filePath: repository.getBackupPath(backup.fileName)
    }
  }

  switchAccountDatabase(dbPath: string | null): void {
    closeDatabase()
    if (dbPath) {
      process.env.NOVUSPOS_DB_PATH = dbPath
    } else {
      delete process.env.NOVUSPOS_DB_PATH
      delete process.env.NEXUSPOS_DB_PATH
    }

    // Reconstruye repositorios, servicios y canales IPC sobre la nueva conexión.
    this.rebuildHandlers()

    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.reload()
    }
  }
}

import { app, BrowserWindow } from 'electron'
import Database from 'better-sqlite3'
import { mkdirSync, rmSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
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
    return this.createBackupForDatabase(account.dbPath)
  }

  async createBackupForDatabase(dbPath: string): Promise<LocalBackupInfo> {
    const backupDirectory = join(dirname(dbPath), 'backups')
    mkdirSync(backupDirectory, { recursive: true })
    const db = new Database(dbPath)
    const repository = new SqliteDatabaseMaintenanceRepository(
      db,
      backupDirectory,
      LATEST_MIGRATION_VERSION,
      dbPath,
      () => {
        if (db.open) db.close()
      }
    )
    try {
      const backup = await repository.createBackup()
      return {
        fileName: backup.fileName,
        createdAt: backup.createdAt,
        sha256: backup.sha256,
        filePath: repository.getBackupPath(backup.fileName)
      }
    } finally {
      if (db.open) db.close()
    }
  }

  getCloudBackupPath(dbPath: string): string {
    const directory = join(dirname(dbPath), 'backups')
    mkdirSync(directory, { recursive: true })
    return join(directory, 'remote-latest.sqlite')
  }

  async restoreAccountBackup(dbPath: string, sourcePath: string): Promise<void> {
    // La base destino se acaba de crear y no está abierta: no hay copia de
    // seguridad que preservar, solo validación y reemplazo atómico.
    const repository = new SqliteDatabaseMaintenanceRepository(
      getDatabase(),
      join(dirname(dbPath), 'backups'),
      LATEST_MIGRATION_VERSION,
      dbPath,
      closeDatabase
    )
    await repository.restoreBackupInto(sourcePath, dbPath, false)
  }

  removeAccountDatabase(dbPath: string): void {
    const resolvedPath = resolve(dbPath)
    const accountDirectory = dirname(resolvedPath)
    const accountsDirectory = resolve(join(app.getPath('userData'), 'accounts'))
    if (
      basename(resolvedPath) !== 'novuspos.sqlite' ||
      dirname(accountDirectory) !== accountsDirectory
    ) {
      throw new Error('La ruta de la base de datos de la cuenta no es válida.')
    }

    const isActiveDatabase = resolve(getDatabaseFilePath()) === resolvedPath
    if (isActiveDatabase) closeDatabase()
    try {
      rmSync(accountDirectory, { recursive: true, force: true })
    } catch (error) {
      if (isActiveDatabase) this.rebuildHandlers()
      throw error
    }

    if (isActiveDatabase) this.switchAccountDatabase(null)
  }

  switchAccountDatabase(dbPath: string | null, reloadWindow = true): void {
    closeDatabase()
    if (dbPath) {
      process.env.NOVUSPOS_DB_PATH = dbPath
    } else {
      delete process.env.NOVUSPOS_DB_PATH
      delete process.env.NEXUSPOS_DB_PATH
    }

    // Reconstruye repositorios, servicios y canales IPC sobre la nueva conexión.
    this.rebuildHandlers()

    if (reloadWindow) {
      for (const window of BrowserWindow.getAllWindows()) {
        window.webContents.reload()
      }
    }
  }
}

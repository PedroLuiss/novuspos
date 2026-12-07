import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { API_CONFIG } from '@shared/config/api.config'
import { IPC_CHANNELS, type DesktopAppUpdateState } from '@shared/contracts'
import { JsonDeviceAccountRepository } from '../persistence/device-account.json'
import type { DeviceAccountRepository } from '../../ports/device-account.repository'

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000
const INITIAL_UPDATE_CHECK_DELAY_MS = 15 * 1000
const UPDATE_ERROR_MESSAGE = 'No se pudo completar la actualización. Inténtalo de nuevo más tarde.'

export class ElectronAppUpdater {
  private state: DesktopAppUpdateState = { status: 'idle' }
  private detectedVersion: string | null = null
  private checkTimer: NodeJS.Timeout | null = null
  private intervalTimer: NodeJS.Timeout | null = null
  private isChecking = false

  constructor(private readonly accounts: DeviceAccountRepository) {
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false

    autoUpdater.on('update-available', (info) => {
      this.detectedVersion = info.version
      this.publish({ status: 'available', version: info.version })
    })
    autoUpdater.on('update-not-available', () => {
      if (this.state.status === 'available' || this.state.status === 'error') {
        this.detectedVersion = null
        this.publish({ status: 'idle' })
      }
    })
    autoUpdater.on('download-progress', (progress) => {
      if (!this.detectedVersion) return
      this.publish({
        status: 'downloading',
        version: this.detectedVersion,
        percent: Math.min(100, Math.max(0, progress.percent))
      })
    })
    autoUpdater.on('update-downloaded', () => {
      if (!this.detectedVersion) return
      this.publish({ status: 'downloaded', version: this.detectedVersion })
    })
    autoUpdater.on('error', (error) => {
      console.error('[updater] Error al comprobar o descargar la actualización:', error)
      if (this.state.status === 'downloading') {
        this.publish({
          status: 'error',
          version: this.detectedVersion ?? undefined,
          message: UPDATE_ERROR_MESSAGE
        })
      }
    })
  }

  start(): void {
    if (!app.isPackaged || process.platform !== 'win32' || this.checkTimer) return

    this.checkTimer = setTimeout(() => {
      this.checkTimer = null
      void this.checkForUpdates()
    }, INITIAL_UPDATE_CHECK_DELAY_MS)
    this.intervalTimer = setInterval(() => {
      void this.checkForUpdates()
    }, UPDATE_CHECK_INTERVAL_MS)
  }

  stop(): void {
    if (this.checkTimer) clearTimeout(this.checkTimer)
    if (this.intervalTimer) clearInterval(this.intervalTimer)
    this.checkTimer = null
    this.intervalTimer = null
  }

  getState(): DesktopAppUpdateState {
    return this.state
  }

  async install(): Promise<void> {
    if (this.state.status !== 'available' && this.state.status !== 'error') {
      throw new Error('No hay una actualización lista para instalar.')
    }
    if (!this.detectedVersion) {
      throw new Error('No se pudo identificar la versión de la actualización.')
    }

    const version = this.detectedVersion
    this.publish({ status: 'downloading', version, percent: 0 })
    try {
      await autoUpdater.downloadUpdate()
      this.publish({ status: 'installing', version })
      autoUpdater.quitAndInstall()
    } catch (error) {
      console.error('[updater] No se pudo instalar la actualización:', error)
      this.publish({ status: 'error', version, message: UPDATE_ERROR_MESSAGE })
      throw new Error(UPDATE_ERROR_MESSAGE)
    }
  }

  private async checkForUpdates(): Promise<void> {
    if (this.isChecking || !app.isPackaged || process.platform !== 'win32') return

    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account || !account.token || account.requiresReauthentication) return

    this.isChecking = true
    try {
      const baseUrl = API_CONFIG.baseUrl.replace(/\/+$/, '')
      const response = await fetch(`${baseUrl}${API_CONFIG.endpoints.desktopUpdateVersion}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(API_CONFIG.timeoutMs)
      })
      if (!response.ok) {
        throw new Error(`La API respondió HTTP ${response.status} al consultar actualizaciones.`)
      }

      const payload: unknown = await response.json()
      const version =
        payload && typeof payload === 'object' && 'version' in payload
          ? (payload as { version?: unknown }).version
          : null
      if (typeof version !== 'string' || version.length === 0) {
        this.detectedVersion = null
        if (this.state.status === 'available' || this.state.status === 'error') {
          this.publish({ status: 'idle' })
        }
        return
      }

      autoUpdater.requestHeaders = { Authorization: `Bearer ${account.token}` }
      autoUpdater.setFeedURL({
        provider: 'generic',
        url: `${baseUrl}${API_CONFIG.endpoints.desktopUpdateFeed}`
      })
      await autoUpdater.checkForUpdates()
    } catch (error) {
      console.warn('[updater] No se pudo comprobar si hay actualizaciones:', error)
    } finally {
      this.isChecking = false
    }
  }

  private publish(state: DesktopAppUpdateState): void {
    this.state = state
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed() && !window.webContents.isDestroyed()) {
        window.webContents.send(IPC_CHANNELS.appUpdate.state, state)
      }
    }
  }
}

let updater: ElectronAppUpdater | null = null

export function getElectronAppUpdater(): ElectronAppUpdater {
  if (!updater) updater = new ElectronAppUpdater(new JsonDeviceAccountRepository())
  return updater
}

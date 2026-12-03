import { app } from 'electron'
import { createHash } from 'node:crypto'
import os from 'node:os'
import type { DeviceAccount, DeviceAccountRepository } from '../../ports/device-account.repository'
import {
  DesktopPresenceError,
  type DesktopMachineInfo,
  type DesktopPresencePort
} from '../../ports/desktop-presence.port'

const HEARTBEAT_INTERVAL_MS = 45_000

/**
 * Mantiene el estado "en línea" del escritorio en la landing. El intervalo vive
 * fuera del composition root para no duplicarse cuando se reconstruyen los IPC
 * al cambiar de cuenta. Si no hay cuenta activa no envía nada.
 */
export class DesktopPresenceService {
  private timer: NodeJS.Timeout | null = null
  private lastWarningAt = 0
  private enabled = false
  private rejectedToken: string | null = null
  private tokenRejectedHandler: ((token: string) => void) | null = null

  constructor(
    private readonly accounts: DeviceAccountRepository,
    private readonly port: DesktopPresencePort
  ) {}

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => void this.sendNow(), HEARTBEAT_INTERVAL_MS)
    this.timer.unref?.()
  }

  setEnabled(enabled: boolean): void {
    const account = this.activeAccount()
    this.enabled = enabled && (!account || account.token !== this.rejectedToken)
    if (this.enabled) void this.sendNow()
  }

  setTokenRejectedHandler(handler: (token: string) => void): void {
    this.tokenRejectedHandler = handler
  }

  pauseForRejectedToken(token: string): void {
    this.rejectedToken = token
    this.enabled = false
  }

  allowToken(token: string): void {
    if (this.rejectedToken === token) this.rejectedToken = null
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  /** Envía un heartbeat inmediato; se usa al configurar o reactivar la cuenta. */
  async sendNow(): Promise<void> {
    if (!this.enabled) return
    const account = this.activeAccount()
    if (!account || account.token === this.rejectedToken) return

    try {
      await this.port.heartbeat(account.token, this.collectInfo(account))
    } catch (error) {
      if (this.handleUnauthorized(error, account.token)) return
      this.warn('No se pudo reportar el estado del equipo a la landing:', error)
    }
  }

  /** Marca el equipo como desconectado (cierre de cuenta o desvinculación). */
  async disconnect(account?: DeviceAccount): Promise<void> {
    const target = account ?? this.activeAccount()
    if (!target || target.token === this.rejectedToken) return

    try {
      await this.port.disconnect(target.token, this.deviceId())
    } catch (error) {
      if (this.handleUnauthorized(error, target.token)) return
      this.warn('No se pudo marcar el equipo como desconectado:', error)
    }
  }

  private handleUnauthorized(error: unknown, token: string): boolean {
    if (!(error instanceof DesktopPresenceError) || error.status !== 401) return false
    if (this.tokenRejectedHandler) this.tokenRejectedHandler(token)
    else this.pauseForRejectedToken(token)
    console.warn('[presence] Token rechazado por la API; se pausa el heartbeat de esta cuenta.')
    return true
  }

  private activeAccount(): DeviceAccount | null {
    const config = this.accounts.load()
    return config.accounts.find((account) => account.id === config.activeAccountId) ?? null
  }

  private collectInfo(account: DeviceAccount): DesktopMachineInfo {
    const cpus = os.cpus()

    return {
      deviceId: this.deviceId(),
      hostname: os.hostname(),
      platform: process.platform,
      osName: this.osName(),
      osVersion: os.version(),
      arch: os.arch(),
      cpuModel: cpus[0]?.model?.trim() || 'Procesador no identificado',
      cpuCores: cpus.length,
      totalMemoryBytes: os.totalmem(),
      appVersion: app.getVersion(),
      packaged: app.isPackaged,
      locale: app.getLocale(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      branch: account.company.branch || '',
      station: account.company.station || ''
    }
  }

  /** Identificador estable por instalación/equipo, sin exponer datos personales. */
  private deviceId(): string {
    const seed = [os.hostname(), process.platform, os.arch(), app.getPath('userData')].join('|')
    return createHash('sha256').update(seed).digest('hex').slice(0, 32)
  }

  private osName(): string {
    if (process.platform === 'win32') return 'Windows'
    if (process.platform === 'darwin') return 'macOS'
    if (process.platform === 'linux') return 'Linux'
    return process.platform
  }

  private warn(message: string, error: unknown): void {
    const now = Date.now()
    // Evita llenar la consola cuando el equipo está sin internet.
    if (now - this.lastWarningAt < 5 * 60_000) return
    this.lastWarningAt = now
    console.warn(`[presence] ${message}`, error)
  }
}

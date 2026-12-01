/** Datos técnicos que el escritorio reporta a la landing. */
export interface DesktopMachineInfo {
  deviceId: string
  hostname: string
  platform: string
  osName: string
  osVersion: string
  arch: string
  cpuModel: string
  cpuCores: number
  totalMemoryBytes: number
  appVersion: string
  packaged: boolean
  locale: string
  timezone: string
  branch: string
  station: string
}

/** Comunicación de presencia (heartbeat) con la API de la landing. */
export interface DesktopPresencePort {
  heartbeat(token: string, info: DesktopMachineInfo): Promise<void>
  disconnect(token: string, deviceId: string): Promise<void>
}

export class DesktopPresenceError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
    this.name = 'DesktopPresenceError'
  }
}

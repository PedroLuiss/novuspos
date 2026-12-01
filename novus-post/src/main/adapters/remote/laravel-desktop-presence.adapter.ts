import { API_CONFIG } from '@shared/config/api.config'
import {
  DesktopPresenceError,
  type DesktopMachineInfo,
  type DesktopPresencePort
} from '../../ports/desktop-presence.port'

/** Envía el estado del equipo a la API usando el token de la cuenta afiliada. */
export class LaravelDesktopPresenceAdapter implements DesktopPresencePort {
  async heartbeat(token: string, info: DesktopMachineInfo): Promise<void> {
    await this.post(API_CONFIG.endpoints.devicesHeartbeat, token, {
      device_id: info.deviceId,
      hostname: info.hostname,
      platform: info.platform,
      os_name: info.osName,
      os_version: info.osVersion,
      arch: info.arch,
      cpu_model: info.cpuModel,
      cpu_cores: info.cpuCores,
      total_memory_bytes: info.totalMemoryBytes,
      app_version: info.appVersion,
      packaged: info.packaged,
      locale: info.locale,
      timezone: info.timezone,
      branch: info.branch,
      station: info.station
    })
  }

  async disconnect(token: string, deviceId: string): Promise<void> {
    await this.post(API_CONFIG.endpoints.devicesDisconnect, token, { device_id: deviceId })
  }

  private async post(endpoint: string, token: string, body: unknown): Promise<void> {
    const baseUrl = API_CONFIG.baseUrl.replace(/\/+$/, '')
    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Client-Platform': 'NovusPOS-Desktop'
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(API_CONFIG.timeoutMs)
    })

    if (!response.ok) {
      throw new DesktopPresenceError(
        `La API respondió HTTP ${response.status} al reportar el equipo.`,
        response.status
      )
    }
  }
}

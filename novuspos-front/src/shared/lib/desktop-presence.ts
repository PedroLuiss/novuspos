/** Estado y datos del equipo donde está instalado y activado NovusPOS Desktop. */

export interface DesktopDeviceSummary {
  connected: boolean
  status: 'connected' | 'disconnected'
  deviceId: string | null
  hostname: string | null
  platform: string | null
  osName: string | null
  osVersion: string | null
  arch: string | null
  cpuModel: string | null
  cpuCores: number | null
  totalMemoryBytes: number | null
  appVersion: string | null
  packaged: boolean
  locale: string | null
  timezone: string | null
  branch: string | null
  station: string | null
  ipAddress: string | null
  country: string | null
  region: string | null
  city: string | null
  isp: string | null
  firstSeenAt: string | null
  lastSeenAt: string | null
  disconnectedAt: string | null
}

export const EMPTY_DESKTOP_DEVICE: DesktopDeviceSummary = {
  connected: false,
  status: 'disconnected',
  deviceId: null,
  hostname: null,
  platform: null,
  osName: null,
  osVersion: null,
  arch: null,
  cpuModel: null,
  cpuCores: null,
  totalMemoryBytes: null,
  appVersion: null,
  packaged: false,
  locale: null,
  timezone: null,
  branch: null,
  station: null,
  ipAddress: null,
  country: null,
  region: null,
  city: null,
  isp: null,
  firstSeenAt: null,
  lastSeenAt: null,
  disconnectedAt: null,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

function number(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return null
}

/** Normaliza la respuesta plana de Laravel y tolera un objeto vacío. */
export function normalizeDesktopDevice(payload: unknown): DesktopDeviceSummary {
  if (!isRecord(payload)) return { ...EMPTY_DESKTOP_DEVICE }

  const connected = payload.connected === true || payload.status === 'connected'

  return {
    connected,
    status: connected ? 'connected' : 'disconnected',
    deviceId: text(payload.deviceId),
    hostname: text(payload.hostname),
    platform: text(payload.platform),
    osName: text(payload.osName),
    osVersion: text(payload.osVersion),
    arch: text(payload.arch),
    cpuModel: text(payload.cpuModel),
    cpuCores: number(payload.cpuCores),
    totalMemoryBytes: number(payload.totalMemoryBytes),
    appVersion: text(payload.appVersion),
    packaged: payload.packaged === true,
    locale: text(payload.locale),
    timezone: text(payload.timezone),
    branch: text(payload.branch),
    station: text(payload.station),
    ipAddress: text(payload.ipAddress),
    country: text(payload.country),
    region: text(payload.region),
    city: text(payload.city),
    isp: text(payload.isp),
    firstSeenAt: text(payload.firstSeenAt),
    lastSeenAt: text(payload.lastSeenAt),
    disconnectedAt: text(payload.disconnectedAt),
  }
}

/** Equipo de ejemplo para el modo demo del portal. */
export function createDemoDesktopDevice(): DesktopDeviceSummary {
  return {
    connected: true,
    status: 'connected',
    deviceId: 'demo-device',
    hostname: 'CAJA-01-DEMO',
    platform: 'win32',
    osName: 'Windows 11 Pro',
    osVersion: '10.0.22631',
    arch: 'x64',
    cpuModel: 'Intel Core i5-12400',
    cpuCores: 12,
    totalMemoryBytes: 17_179_869_184,
    appVersion: '1.0.0',
    packaged: true,
    locale: 'es-VE',
    timezone: 'America/Caracas',
    branch: 'Sucursal Central',
    station: 'CAJA-01',
    ipAddress: '190.0.0.1',
    country: 'Venezuela',
    region: 'Distrito Capital',
    city: 'Caracas',
    isp: 'Proveedor de demostración',
    firstSeenAt: new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    disconnectedAt: null,
  }
}

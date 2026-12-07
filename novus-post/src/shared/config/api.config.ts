/**
 * Configuración centralizada de Endpoints para la API de Laravel (NovusPOS Cloud / Landing).
 * Esta configuración es compartida entre `main`, `preload` y `renderer`.
 *
 * Para apuntar a tu servidor de Laravel:
 * - En local: 'http://127.0.0.1:8000/api/v1' o 'http://novuspos.test/api/v1'
 * - En producción: 'https://api.novuspos.pe/api/v1'
 */

export interface ApiConfiguration {
  /** URL base de la API de Laravel */
  baseUrl: string
  /** Tiempo de espera máximo en milisegundos */
  timeoutMs: number
  /** Endpoints del módulo de Autenticación y Cuentas */
  endpoints: {
    login: string
    loginPin: string
    logout: string
    me: string
    forgotPassword: string
    verifyOtp: string
    consumeOtp: string
    resetPassword: string
    panelOverview: string
    panelNotifications: string
    panelNotificationsMarkRead: string
    panelDesktopDevicesLan: string
    backupsLatest: string
    backups: string
    backupsDownload: string
    devicesHeartbeat: string
    devicesDisconnect: string
    issueReports: string
    desktopUpdateVersion: string
    desktopUpdateFeed: string
  }
  /** Cliente Reverb compatible con la configuración pública de la landing. */
  realtime: {
    key: string
    host: string
    port: number
    scheme: 'http' | 'https'
  }
}

const apiBaseUrl =
  (typeof process !== 'undefined' && process.env?.NOVUS_API_URL) ||
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL) ||
  'http://127.0.0.1:8000/api/v1'

const viteEnv =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    : undefined
const envValue = (nodeName: string, viteName: string): string | undefined =>
  (typeof process !== 'undefined' ? process.env?.[nodeName] : undefined) ?? viteEnv?.[viteName]
const apiUrl = new URL(apiBaseUrl)

/** Configuración por defecto de la API de Laravel */
export const API_CONFIG: ApiConfiguration = {
  baseUrl: apiBaseUrl,
  timeoutMs: 6000,
  endpoints: {
    login: '/auth/login',
    loginPin: '/auth/pin-login',
    logout: '/auth/logout',
    me: '/auth/me',
    forgotPassword: '/auth/forgot-password',
    verifyOtp: '/auth/verify-otp',
    consumeOtp: '/auth/consume-otp',
    resetPassword: '/auth/reset-password',
    panelOverview: '/panel/overview',
    panelNotifications: '/panel/notifications',
    panelNotificationsMarkRead: '/panel/notifications/mark-read',
    panelDesktopDevicesLan: '/panel/desktop-devices/lan',
    backupsLatest: '/backups/latest',
    backups: '/backups',
    backupsDownload: '/backups/download',
    devicesHeartbeat: '/desktop-devices/heartbeat',
    devicesDisconnect: '/desktop-devices/disconnect',
    issueReports: '/support/tickets',
    desktopUpdateVersion: '/landing/update/version',
    desktopUpdateFeed: '/landing/update/'
  },
  realtime: {
    key: envValue('NOVUS_REVERB_APP_KEY', 'VITE_REVERB_APP_KEY') || 'zf4aifkhk3ayssh79too',
    host: envValue('NOVUS_REVERB_HOST', 'VITE_REVERB_HOST') || apiUrl.hostname,
    port: Number(envValue('NOVUS_REVERB_PORT', 'VITE_REVERB_PORT')) || 8080,
    scheme:
      (envValue('NOVUS_REVERB_SCHEME', 'VITE_REVERB_SCHEME') as 'http' | 'https' | undefined) ||
      (apiUrl.protocol === 'https:' ? 'https' : 'http')
  }
}

/** Estructura de respuesta exitosa estándar de Laravel */
export interface LaravelAuthSuccessResponse {
  token?: string
  user?: {
    id: string | number
    name: string
    email: string
    username?: string
    role?: 'ADMIN' | 'CASHIER' | 'SUPERVISOR' | string
    branch?: string
    station?: string
    active?: boolean
    subscriptionActive?: boolean
  }
  data?: {
    token?: string
    user?: LaravelAuthSuccessResponse['user']
  }
  message?: string
}

/** Estructura de error de validación estándar de Laravel (422 Unprocessable Entity) */
export interface LaravelValidationErrorResponse {
  message: string
  errors?: Record<string, string[]>
}

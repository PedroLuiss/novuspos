import { ipcMain as electronIpcMain } from 'electron'
import type { IpcMainInvokeEvent } from 'electron'
import { IPC_CHANNELS, LAN_RPC_CHANNELS } from '@shared/contracts'
import type { User } from '@shared/contracts'
import type { AuthService } from '../domain/auth/auth.service'
import type { LanTerminalPort } from '../ports/lan-terminal.port'

const availableWhileLocked = new Set<string>([
  IPC_CHANNELS.bootstrap.getState,
  IPC_CHANNELS.bootstrap.activate,
  IPC_CHANNELS.bootstrap.closeAccount,
  ...Object.values(IPC_CHANNELS.appWindow)
])
const setupChannels = new Set<string>([
  IPC_CHANNELS.bootstrap.login,
  IPC_CHANNELS.bootstrap.configure
])
const satelliteLocalOnlyChannels = new Set<string>([
  ...Object.values(IPC_CHANNELS.database),
  IPC_CHANNELS.auth.sendOtp,
  IPC_CHANNELS.auth.verifyOtp,
  IPC_CHANNELS.auth.resetPassword
])

let subscriptionAccessAllowed = false
let subscriptionExpiresAt: number | null = null
let provisionalAccessAllowed = false
let bootstrapSetupAllowed = false
let lanProxy: LanTerminalPort | null = null
const lanHandlers = new Map<string, (...args: unknown[]) => unknown>()

const lanRpcChannels = new Set<string>(LAN_RPC_CHANNELS)

const lanAuthChannels = new Set<string>([
  IPC_CHANNELS.auth.login,
  IPC_CHANNELS.auth.loginPin,
  IPC_CHANNELS.auth.logout,
  IPC_CHANNELS.auth.getCurrentUser
])

export function setLanIpcProxy(proxy: LanTerminalPort | null): void {
  lanProxy = proxy
}

export function isLanRpcChannel(channel: string): boolean {
  return lanRpcChannels.has(channel)
}

export function isLanAuthChannel(channel: string): boolean {
  return lanAuthChannels.has(channel)
}

export function isSubscriptionAccessAllowed(): boolean {
  return (
    subscriptionAccessAllowed &&
    (provisionalAccessAllowed ||
      (subscriptionExpiresAt !== null && subscriptionExpiresAt >= Date.now()))
  )
}

export function clearLanIpcHandlers(): void {
  lanHandlers.clear()
}

export function invokeLanChannel(
  channel: string,
  args: unknown[],
  user: User,
  auth: AuthService
): unknown {
  if (!isSubscriptionAccessAllowed()) {
    throw new Error('La suscripción de la Caja Maestra no está activa.')
  }
  if (!isLanRpcChannel(channel) || isLanAuthChannel(channel)) {
    throw new Error('El canal solicitado no está disponible para terminales LAN.')
  }
  const handler = lanHandlers.get(channel)
  if (!handler) throw new Error('El servicio de la Caja Maestra no está listo.')
  return auth.withSessionUser(user, () => handler(...args))
}

export function setSubscriptionAccess(
  allowed: boolean,
  expiresAt: string | null = null,
  allowSetup = false,
  allowWithoutExpiry = false
): void {
  const expiration = expiresAt ? new Date(`${expiresAt}T23:59:59`).getTime() : Number.NaN
  subscriptionExpiresAt = Number.isFinite(expiration) ? expiration : null
  provisionalAccessAllowed = allowWithoutExpiry && subscriptionExpiresAt === null
  bootstrapSetupAllowed = allowSetup
  subscriptionAccessAllowed =
    allowed &&
    (provisionalAccessAllowed ||
      (subscriptionExpiresAt !== null && subscriptionExpiresAt >= Date.now()))
}

export const guardedIpcMain: Pick<typeof electronIpcMain, 'handle'> = {
  handle(channel, listener): void {
    if (isLanRpcChannel(channel)) {
      lanHandlers.set(channel, (...args) =>
        Reflect.apply(listener, undefined, [{} as IpcMainInvokeEvent, ...args])
      )
    }

    electronIpcMain.handle(channel, async (event, ...args) => {
      const licenseIsCurrent = isSubscriptionAccessAllowed()

      if (
        !licenseIsCurrent &&
        !availableWhileLocked.has(channel) &&
        !(bootstrapSetupAllowed && setupChannels.has(channel))
      ) {
        throw new Error('La suscripción no está activa. Renueve la licencia para continuar.')
      }

      if (lanProxy && satelliteLocalOnlyChannels.has(channel)) {
        throw new Error(
          'Esta operación solo está disponible en la Caja Maestra para proteger los datos compartidos.'
        )
      }
      if (lanProxy?.handles(channel)) return lanProxy.invoke(channel, args)
      return listener(event, ...args)
    })
  }
}

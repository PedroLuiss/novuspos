import { ipcMain as electronIpcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/contracts'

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

let subscriptionAccessAllowed = false
let subscriptionExpiresAt: number | null = null
let bootstrapSetupAllowed = false

export function setSubscriptionAccess(
  allowed: boolean,
  expiresAt: string | null = null,
  allowSetup = false
): void {
  const expiration = expiresAt ? new Date(`${expiresAt}T23:59:59`).getTime() : Number.NaN
  subscriptionExpiresAt = Number.isFinite(expiration) ? expiration : null
  bootstrapSetupAllowed = allowSetup
  subscriptionAccessAllowed =
    allowed && subscriptionExpiresAt !== null && subscriptionExpiresAt >= Date.now()
}

export const guardedIpcMain: Pick<typeof electronIpcMain, 'handle'> = {
  handle(channel, listener): void {
    electronIpcMain.handle(channel, (event, ...args) => {
      const licenseIsCurrent =
        subscriptionAccessAllowed &&
        subscriptionExpiresAt !== null &&
        subscriptionExpiresAt >= Date.now()

      if (
        !licenseIsCurrent &&
        !availableWhileLocked.has(channel) &&
        !(bootstrapSetupAllowed && setupChannels.has(channel))
      ) {
        throw new Error('La suscripción no está activa. Renueve la licencia para continuar.')
      }

      return listener(event, ...args)
    })
  }
}

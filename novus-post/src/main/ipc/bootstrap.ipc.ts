import { IPC_CHANNELS } from '@shared/contracts'
import type {
  BootstrapConfigureInput,
  BootstrapLoginInput,
  BootstrapState
} from '@shared/contracts'
import type { BootstrapService } from '../domain/bootstrap/bootstrap.service'
import { guardedIpcMain as ipcMain, setSubscriptionAccess } from './ipc-guard'

/** Canales de arranque: se registran junto al resto de IPC de la aplicación. */
export function registerBootstrapIpc(bootstrap: BootstrapService): void {
  const refreshLicenseState = async (): Promise<BootstrapState> => {
    const state = await bootstrap.getState()
    const hasAffiliatedAccount = !state.needsBootstrap && state.account !== null
    setSubscriptionAccess(
      hasAffiliatedAccount && !state.account?.needsReactivation,
      state.account?.expiresAt ?? null,
      !hasAffiliatedAccount,
      state.account?.subscriptionStatus === 'pending_review' && !state.account.offline
    )
    return state
  }

  ipcMain.handle(IPC_CHANNELS.bootstrap.getState, async () => {
    try {
      return await refreshLicenseState()
    } catch (error) {
      setSubscriptionAccess(false)
      console.error('[bootstrap] No se pudo revalidar la suscripción:', error)
      throw error
    }
  })
  ipcMain.handle(IPC_CHANNELS.bootstrap.login, (_event, input: BootstrapLoginInput) =>
    bootstrap.login(input)
  )
  ipcMain.handle(
    IPC_CHANNELS.bootstrap.configure,
    async (_event, input: BootstrapConfigureInput) => {
      const result = await bootstrap.configure(input)
      if (result.success) await refreshLicenseState()
      return result
    }
  )
  ipcMain.handle(
    IPC_CHANNELS.bootstrap.activate,
    async (_event, input: { activationKey: string }) => {
      const result = await bootstrap.activate(input)
      if (result.success) await refreshLicenseState()
      return result
    }
  )
  ipcMain.handle(IPC_CHANNELS.bootstrap.closeAccount, async () => {
    const result = await bootstrap.closeAccount()
    if (result.success) setSubscriptionAccess(false)
    return result
  })

  if (licenseMonitor) clearInterval(licenseMonitor)
  licenseMonitor = setInterval(() => {
    void refreshLicenseState().catch((error: unknown) => {
      setSubscriptionAccess(false)
      console.error('[bootstrap] No se pudo revalidar la suscripción:', error)
    })
  }, 60_000)
  licenseMonitor.unref()
}

let licenseMonitor: ReturnType<typeof setInterval> | null = null

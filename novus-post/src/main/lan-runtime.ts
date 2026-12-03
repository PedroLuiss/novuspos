import { LanRpcClientAdapter } from './adapters/remote/lan-rpc-client.adapter'
import { LanRpcServer } from './adapters/system/lan-rpc-server'
import type { AuthService } from './domain/auth/auth.service'
import type { DeviceAccount, DeviceAccountRepository } from './ports/device-account.repository'
import { invokeLanChannel, isSubscriptionAccessAllowed, setLanIpcProxy } from './ipc/ipc-guard'

const lanClient = new LanRpcClientAdapter()
let lanServer: LanRpcServer | null = null
let serverLifecycle = Promise.resolve()

export function getLanTerminal(): LanRpcClientAdapter {
  return lanClient
}

export function configureLanRuntime(
  account: DeviceAccount | null,
  accounts: DeviceAccountRepository,
  auth: AuthService
): void {
  const isSatellite = account?.nodeRole === 'satellite'
  if (isSatellite && account) {
    lanClient.configure(account.id, account.activationKey ?? '', account.masterAddress)
    setLanIpcProxy(lanClient)
  } else {
    lanClient.clear()
    setLanIpcProxy(null)
  }

  serverLifecycle = serverLifecycle
    .then(async () => {
      if (lanServer) {
        await lanServer.stop()
        lanServer = null
      }
      if (account && (account.nodeRole ?? 'master') === 'master' && account.activatedAt) {
        const nextServer = new LanRpcServer(
          accounts,
          auth,
          isSubscriptionAccessAllowed,
          invokeLanChannel
        )
        await nextServer.start()
        lanServer = nextServer
        console.info('[lan] Caja Maestra disponible para terminales de la misma cuenta.')
      }
    })
    .catch((error: unknown) => {
      console.error('[lan] No se pudo configurar la conexión LAN:', error)
    })
}

export async function shutdownLanRuntime(): Promise<void> {
  lanClient.clear()
  await serverLifecycle
  if (lanServer) {
    await lanServer.stop()
    lanServer = null
  }
}

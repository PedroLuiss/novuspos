import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/contracts'
import type { BootstrapConfigureInput, BootstrapLoginInput } from '@shared/contracts'
import type { BootstrapService } from '../domain/bootstrap/bootstrap.service'

/** Canales de arranque: se registran junto al resto de IPC de la aplicación. */
export function registerBootstrapIpc(bootstrap: BootstrapService): void {
  ipcMain.handle(IPC_CHANNELS.bootstrap.getState, () => bootstrap.getState())
  ipcMain.handle(IPC_CHANNELS.bootstrap.login, (_event, input: BootstrapLoginInput) =>
    bootstrap.login(input)
  )
  ipcMain.handle(IPC_CHANNELS.bootstrap.configure, (_event, input: BootstrapConfigureInput) =>
    bootstrap.configure(input)
  )
  ipcMain.handle(IPC_CHANNELS.bootstrap.activate, (_event, input: { activationKey: string }) =>
    bootstrap.activate(input)
  )
  ipcMain.handle(IPC_CHANNELS.bootstrap.closeAccount, () => bootstrap.closeAccount())
}

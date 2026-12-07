import { IPC_CHANNELS } from '@shared/contracts'
import type { ElectronAppUpdater } from '../adapters/system/electron-app-updater'
import { guardedIpcMain as ipcMain } from './ipc-guard'

export function registerAppUpdateIpc(updater: ElectronAppUpdater): void {
  ipcMain.handle(IPC_CHANNELS.appUpdate.getState, () => updater.getState())
  ipcMain.handle(IPC_CHANNELS.appUpdate.install, () => updater.install())
}

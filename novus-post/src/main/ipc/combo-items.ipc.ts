import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type { ComboItem, ComboItemInput, ComboItemFilter } from '@shared/contracts'
import type { ComboItemService } from '../domain/combo-items/combo-item.service'
import { executeWithStockAlert } from './stock-alerts.ipc'

/** Registra los canales IPC del dominio Componentes de Combo. */
export function registerComboItemIpc(combos: ComboItemService, checkStock: () => void): void {
  ipcMain.handle(IPC_CHANNELS.comboItems.list, (_event, filter?: ComboItemFilter) =>
    combos.list(filter)
  )

  ipcMain.handle(IPC_CHANNELS.comboItems.create, (_event, input: ComboItemInput) =>
    executeWithStockAlert(() => combos.create(input), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.comboItems.update, (_event, item: ComboItem) =>
    executeWithStockAlert(() => combos.update(item), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.comboItems.softDelete, (_event, id: string) => {
    return executeWithStockAlert(() => combos.softDelete(id), checkStock)
  })

  ipcMain.handle(IPC_CHANNELS.comboItems.toggleStatus, (_event, id: string) =>
    executeWithStockAlert(() => combos.toggleStatus(id), checkStock)
  )
}

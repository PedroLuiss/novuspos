import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type { CreateSaleInput, SuspendedSale } from '@shared/contracts'
import type { SalesService } from '../domain/sales/sales.service'
import { executeWithStockAlert } from './stock-alerts.ipc'

export function registerSalesIpc(sales: SalesService, checkStock: () => void): void {
  ipcMain.handle(IPC_CHANNELS.sales.complete, (_event, input: CreateSaleInput) =>
    executeWithStockAlert(() => sales.complete(input), checkStock)
  )
  ipcMain.handle(IPC_CHANNELS.sales.listSuspended, () => sales.listSuspended())
  ipcMain.handle(IPC_CHANNELS.sales.suspend, (_event, sale: SuspendedSale) => sales.suspend(sale))
  ipcMain.handle(IPC_CHANNELS.sales.deleteSuspended, (_event, id: string) =>
    sales.deleteSuspended(id)
  )
}

import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type { ProductBatch, ProductBatchInput, ProductBatchFilter } from '@shared/contracts'
import type { ProductBatchService } from '../domain/product-batches/product-batch.service'
import { executeWithStockAlert } from './stock-alerts.ipc'

/** Registra los canales IPC del dominio Lotes y caducidad. */
export function registerProductBatchIpc(
  batches: ProductBatchService,
  checkStock: () => void
): void {
  ipcMain.handle(IPC_CHANNELS.productBatches.list, (_event, filter?: ProductBatchFilter) =>
    batches.list(filter)
  )

  ipcMain.handle(IPC_CHANNELS.productBatches.receive, (_event, input: ProductBatchInput) =>
    executeWithStockAlert(() => batches.receive(input), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.productBatches.update, (_event, batch: ProductBatch) =>
    executeWithStockAlert(() => batches.update(batch), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.productBatches.softDelete, (_event, id: string) => {
    return executeWithStockAlert(() => batches.softDelete(id), checkStock)
  })
}

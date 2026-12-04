import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type { ProductType, ProductTypeInput, ProductTypeFilter } from '@shared/contracts'
import type { ProductTypeService } from '../domain/product-types/product-type.service'
import { executeWithStockAlert } from './stock-alerts.ipc'

/** Registra los canales IPC del dominio Tipos de Producto. */
export function registerProductTypeIpc(types: ProductTypeService, checkStock: () => void): void {
  ipcMain.handle(IPC_CHANNELS.productTypes.list, (_event, filter?: ProductTypeFilter) =>
    types.list(filter)
  )

  ipcMain.handle(IPC_CHANNELS.productTypes.getById, (_event, id: string) => types.getById(id))

  ipcMain.handle(IPC_CHANNELS.productTypes.create, (_event, input: ProductTypeInput) =>
    executeWithStockAlert(() => types.create(input), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.productTypes.update, (_event, type: ProductType) =>
    executeWithStockAlert(() => types.update(type), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.productTypes.softDelete, (_event, id: string) => {
    return executeWithStockAlert(() => types.softDelete(id), checkStock)
  })

  ipcMain.handle(IPC_CHANNELS.productTypes.toggleStatus, (_event, id: string) =>
    executeWithStockAlert(() => types.toggleStatus(id), checkStock)
  )
}

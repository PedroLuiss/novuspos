import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type { Product, ProductInput, ProductFilter, ProductPageQuery } from '@shared/contracts'
import type { ProductService } from '../domain/products/product.service'
import { executeWithStockAlert } from './stock-alerts.ipc'

/** Registra los canales IPC del dominio Productos. */
export function registerProductIpc(products: ProductService, checkStock: () => void): void {
  ipcMain.handle(IPC_CHANNELS.products.list, (_event, filter?: ProductFilter) =>
    products.list(filter)
  )

  ipcMain.handle(IPC_CHANNELS.products.listPage, (_event, query: ProductPageQuery) =>
    products.listPage(query)
  )

  ipcMain.handle(IPC_CHANNELS.products.getById, (_event, id: string) => products.getById(id))

  ipcMain.handle(IPC_CHANNELS.products.listVariants, (_event, parentId: string) =>
    products.listVariants(parentId)
  )

  ipcMain.handle(IPC_CHANNELS.products.create, (_event, input: ProductInput) =>
    executeWithStockAlert(() => products.create(input), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.products.update, (_event, product: Product) =>
    executeWithStockAlert(() => products.update(product), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.products.softDelete, (_event, id: string) =>
    executeWithStockAlert(() => products.softDelete(id), checkStock)
  )

  ipcMain.handle(IPC_CHANNELS.products.toggleStatus, (_event, id: string) =>
    executeWithStockAlert(() => products.toggleStatus(id), checkStock)
  )
}

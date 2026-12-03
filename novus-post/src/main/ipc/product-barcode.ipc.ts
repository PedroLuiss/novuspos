import { guardedIpcMain as ipcMain } from './ipc-guard'
import { IPC_CHANNELS } from '@shared/contracts'
import type {
  ProductBarcode,
  ProductBarcodeInput,
  ProductBarcodeFilter,
  ProductBarcodeLabelInput,
  ProductBarcodePreviewInput
} from '@shared/contracts'
import type { ProductBarcodeService } from '../domain/product-barcodes/product-barcode.service'
import type { ProductService } from '../domain/products/product.service'
import type {
  BarcodeLabelContent,
  BarcodeLabelPrinter
} from '../adapters/hardware/barcode-label-printer'
import type { LanTerminalPort } from '../ports/lan-terminal.port'
import { ValidationError } from '../domain/shared/errors'

function isBarcodeLabelContent(value: unknown): value is BarcodeLabelContent {
  if (!value || typeof value !== 'object') return false
  const content = value as Partial<BarcodeLabelContent>
  return (
    typeof content.productCode === 'string' &&
    typeof content.productName === 'string' &&
    typeof content.salePrice === 'number' &&
    typeof content.barcode === 'string' &&
    typeof content.format === 'string' &&
    typeof content.copies === 'number' &&
    typeof content.widthMm === 'number' &&
    typeof content.heightMm === 'number' &&
    typeof content.marginMm === 'number' &&
    typeof content.includeProductName === 'boolean' &&
    typeof content.includePrice === 'boolean'
  )
}

/** Registra los canales IPC del dominio Códigos de Barras de Producto. */
export function registerProductBarcodeIpc(
  barcodes: ProductBarcodeService,
  products: ProductService,
  labelPrinter: BarcodeLabelPrinter,
  isSatellite: boolean,
  lanTerminal: LanTerminalPort
): void {
  ipcMain.handle(IPC_CHANNELS.productBarcodes.list, (_event, filter?: ProductBarcodeFilter) =>
    barcodes.list(filter)
  )

  ipcMain.handle(IPC_CHANNELS.productBarcodes.create, (_event, input: ProductBarcodeInput) =>
    barcodes.create(input)
  )

  ipcMain.handle(IPC_CHANNELS.productBarcodes.update, (_event, barcode: ProductBarcode) =>
    barcodes.update(barcode)
  )

  ipcMain.handle(IPC_CHANNELS.productBarcodes.softDelete, (_event, id: string) => {
    barcodes.softDelete(id)
  })

  ipcMain.handle(IPC_CHANNELS.productBarcodes.toggleStatus, (_event, id: string) =>
    barcodes.toggleStatus(id)
  )

  ipcMain.handle(
    IPC_CHANNELS.productBarcodes.previewLabel,
    (_event, input: ProductBarcodePreviewInput) => labelPrinter.preview(input.barcode, input.format)
  )

  ipcMain.handle(IPC_CHANNELS.productBarcodes.listPrinters, (event) =>
    labelPrinter.listPrinters(event.sender)
  )

  const resolveLabel = (input: ProductBarcodeLabelInput): BarcodeLabelContent => {
    const product = products.getById(input.productId)
    if (!product || product.deleted) throw new ValidationError('Producto no encontrado.')

    const activeBarcodes = barcodes
      .findByProductId(product.id)
      .filter((barcode) => barcode.active && !barcode.deleted)
    const barcode = input.barcodeId
      ? activeBarcodes.find((item) => item.id === input.barcodeId)
      : (activeBarcodes.find((item) => item.isPrimary) ?? activeBarcodes[0])
    if (input.barcodeId && !barcode) {
      throw new ValidationError('El código seleccionado no está activo para este producto.')
    }

    return {
      productCode: product.code,
      productName: product.name,
      salePrice: product.salePrice,
      barcode: barcode?.barcode ?? product.code,
      format: input.format ?? barcode?.format ?? 'Code128',
      printerName: input.printerName,
      copies: input.copies,
      widthMm: input.widthMm,
      heightMm: input.heightMm,
      marginMm: input.marginMm,
      includeProductName: input.includeProductName,
      includePrice: input.includePrice
    }
  }

  ipcMain.handle(
    IPC_CHANNELS.productBarcodes.resolveLabel,
    (_event, input: ProductBarcodeLabelInput) => resolveLabel(input)
  )

  const resolveLabelForThisTerminal = async (
    input: ProductBarcodeLabelInput
  ): Promise<BarcodeLabelContent> => {
    if (!isSatellite) return resolveLabel(input)
    const remoteContent = await lanTerminal.invoke(IPC_CHANNELS.productBarcodes.resolveLabel, [
      input
    ])
    if (!isBarcodeLabelContent(remoteContent)) {
      throw new Error('La Caja Maestra devolvió datos de etiqueta no válidos.')
    }
    return remoteContent
  }

  ipcMain.handle(
    IPC_CHANNELS.productBarcodes.printLabels,
    async (event, input: ProductBarcodeLabelInput) => {
      const content = await resolveLabelForThisTerminal(input)
      if (
        content.printerName &&
        !(await labelPrinter.listPrinters(event.sender)).some(
          (printer) => printer.name === content.printerName
        )
      ) {
        throw new ValidationError('La impresora seleccionada ya no está disponible.')
      }
      return labelPrinter.print(content)
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.productBarcodes.downloadLabelsPdf,
    async (_event, input: ProductBarcodeLabelInput) =>
      labelPrinter.downloadPdf(await resolveLabelForThisTerminal(input))
  )
}

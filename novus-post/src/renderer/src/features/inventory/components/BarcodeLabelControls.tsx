import React, { useEffect, useState } from 'react'
import type { BarcodeFormat, BarcodePrinterOption, ProductBarcode } from '@shared/contracts'
import { PRODUCT_BARCODE_FORMATS } from '@shared/lib/product-barcode'

interface BarcodeLabelControlsProps {
  productCode?: string
  barcodes: ProductBarcode[]
  selectedBarcodeId?: string
  barcodeFormat: BarcodeFormat
  printerName: string
  widthMm: number
  heightMm: number
  marginMm: number
  copies: number
  includeProductName: boolean
  includePrice: boolean
  isLoading: boolean
  loadError: string | null
  onBarcodeChange: (id: string) => void
  onBarcodeFormatChange: (format: BarcodeFormat) => void
  onPrinterChange: (name: string) => void
  onWidthChange: (value: number) => void
  onHeightChange: (value: number) => void
  onMarginChange: (value: number) => void
  onCopiesChange: (value: number) => void
  onIncludeProductNameChange: (value: boolean) => void
  onIncludePriceChange: (value: boolean) => void
}

export const BarcodeLabelControls: React.FC<BarcodeLabelControlsProps> = ({
  productCode,
  barcodes,
  selectedBarcodeId,
  barcodeFormat,
  printerName,
  widthMm,
  heightMm,
  marginMm,
  copies,
  includeProductName,
  includePrice,
  isLoading,
  loadError,
  onBarcodeChange,
  onBarcodeFormatChange,
  onPrinterChange,
  onWidthChange,
  onHeightChange,
  onMarginChange,
  onCopiesChange,
  onIncludeProductNameChange,
  onIncludePriceChange
}) => {
  const [printers, setPrinters] = useState<BarcodePrinterOption[]>([])
  const [printerLoadError, setPrinterLoadError] = useState<string | null>(null)
  const [isLoadingPrinters, setIsLoadingPrinters] = useState(true)
  const [printerDetectionAttempt, setPrinterDetectionAttempt] = useState(0)

  const detectPrinters = (): void => {
    setIsLoadingPrinters(true)
    setPrinterLoadError(null)
    setPrinterDetectionAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    let active = true
    void window.api.productBarcodes
      .listPrinters()
      .then((items) => {
        if (!active) return
        setPrinters(items)
        setPrinterLoadError(
          items.length === 0
            ? 'Windows no encontró impresoras instaladas. Conecta la impresora, instala su controlador y vuelve a detectar.'
            : null
        )
      })
      .catch((error: unknown) => {
        if (!active) return
        setPrinters([])
        setPrinterLoadError(
          error instanceof Error
            ? `No se pudieron consultar las impresoras: ${error.message}`
            : 'No se pudieron consultar las impresoras.'
        )
      })
      .finally(() => {
        if (active) setIsLoadingPrinters(false)
      })
    return () => {
      active = false
    }
  }, [printerDetectionAttempt])

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <label className="block font-medium text-slate-700 mb-1">Código a generar</label>
        <select
          value={selectedBarcodeId ?? ''}
          onChange={(event) => onBarcodeChange(event.target.value)}
          disabled={isLoading || barcodes.length === 0}
          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-sm disabled:bg-slate-100"
        >
          {barcodes.length === 0 ? (
            <option value="">Usar código del producto: {productCode ?? '—'}</option>
          ) : (
            barcodes.map((barcode) => (
              <option key={barcode.id} value={barcode.id}>
                {barcode.label ? `${barcode.label} · ` : ''}
                {barcode.barcode} ({barcode.format}){barcode.isPrimary ? ' · Principal' : ''}
              </option>
            ))
          )}
        </select>
        {barcodes.length === 0 && (
          <p className="mt-1 text-[10px] text-slate-500">
            No hay códigos activos guardados; se generará el código del producto en Code128.
          </p>
        )}
        {loadError && (
          <p className="mt-1 text-[10px] text-red-600" role="alert">
            No se pudo cargar el catálogo de códigos: {loadError}
          </p>
        )}
      </div>

      <div>
        <label className="block font-medium text-slate-700 mb-1">Simbología</label>
        <select
          value={barcodeFormat}
          onChange={(event) => onBarcodeFormatChange(event.target.value as BarcodeFormat)}
          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-sm"
        >
          {PRODUCT_BARCODE_FORMATS.map((format) => (
            <option key={format} value={format}>
              {format}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[10px] text-slate-500">
          El lector debe tener habilitada esta simbología. Si se cambia, solo afecta esta etiqueta.
        </p>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label className="block font-medium text-slate-700">Impresora de etiquetas</label>
          <button
            type="button"
            onClick={() => void detectPrinters()}
            disabled={isLoadingPrinters}
            className="text-[10px] font-medium text-[#0067C0] hover:underline disabled:text-slate-400"
          >
            {isLoadingPrinters ? 'Buscando…' : 'Volver a detectar'}
          </button>
        </div>
        <select
          value={printerName}
          onChange={(event) => onPrinterChange(event.target.value)}
          disabled={isLoadingPrinters}
          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-sm disabled:bg-slate-100"
        >
          <option value="">
            {isLoadingPrinters
              ? 'Buscando impresoras en Windows…'
              : printers.length === 0
                ? 'Sin impresoras; intentar diálogo de Windows'
                : 'Elegir en el diálogo de Windows'}
          </option>
          {printerName && !printers.some((printer) => printer.name === printerName) && (
            <option value={printerName}>{printerName} (no disponible)</option>
          )}
          {printers.map((printer) => (
            <option key={printer.name} value={printer.name} title={printer.description}>
              {printer.displayName || printer.name}
            </option>
          ))}
        </select>
        {printerLoadError && (
          <p className="mt-1 text-[10px] text-red-600" role="alert">
            {printerLoadError} También puedes intentar desde el diálogo de Windows.
          </p>
        )}
        <p className="mt-1 text-[10px] text-slate-500">
          Se listan las impresoras configuradas en Windows. Instala el controlador de la impresora
          de etiquetas para que aparezca aquí.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="block font-medium text-slate-700">
          Ancho (mm)
          <input
            type="number"
            min="20"
            max="100"
            value={widthMm}
            onChange={(event) => onWidthChange(Number(event.target.value))}
            className="mt-1 w-full px-2 py-1 bg-white border border-slate-300 rounded-sm font-tabular text-center"
          />
        </label>
        <label className="block font-medium text-slate-700">
          Alto (mm)
          <input
            type="number"
            min="10"
            max="100"
            value={heightMm}
            onChange={(event) => onHeightChange(Number(event.target.value))}
            className="mt-1 w-full px-2 py-1 bg-white border border-slate-300 rounded-sm font-tabular text-center"
          />
        </label>
        <label className="block font-medium text-slate-700">
          Margen (mm)
          <input
            type="number"
            min="0"
            max={Math.max(0, Math.floor(Math.min(widthMm, heightMm) / 2) - 1)}
            value={marginMm}
            onChange={(event) => onMarginChange(Number(event.target.value))}
            className="mt-1 w-full px-2 py-1 bg-white border border-slate-300 rounded-sm font-tabular text-center"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <label className="block font-medium text-slate-700">
          Cantidad de etiquetas
          <input
            type="number"
            min="1"
            max="500"
            value={copies}
            onChange={(event) =>
              onCopiesChange(event.target.value === '' ? 0 : Number(event.target.value))
            }
            className="mt-1 w-full px-2 py-1 bg-white border border-slate-300 rounded-sm font-tabular"
          />
        </label>
        <div className="space-y-2 pt-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeProductName}
              onChange={(event) => onIncludeProductNameChange(event.target.checked)}
              className="rounded text-[#0078D4]"
            />
            <span>Mostrar nombre del producto</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePrice}
              onChange={(event) => onIncludePriceChange(event.target.checked)}
              className="rounded text-[#0078D4]"
            />
            <span>Mostrar precio</span>
          </label>
        </div>
      </div>
    </div>
  )
}

export default BarcodeLabelControls

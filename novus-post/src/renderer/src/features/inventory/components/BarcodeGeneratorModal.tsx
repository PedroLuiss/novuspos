import React, { useEffect, useState } from 'react'
import type {
  BarcodeFormat,
  Product,
  ProductBarcode,
  ProductBarcodeLabelInput
} from '@shared/contracts'
import { getProductBarcodeValidationError } from '@shared/lib/product-barcode'
import ProductSearchSelect from './ProductSearchSelect'
import BarcodeLabelHeader from './BarcodeLabelHeader'
import BarcodeLabelControls from './BarcodeLabelControls'
import BarcodeLabelActions from './BarcodeLabelActions'
import BarcodeLabelPreview from './BarcodeLabelPreview'

interface BarcodeGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
  products: Product[]
}

export const BarcodeGeneratorModal: React.FC<BarcodeGeneratorModalProps> = ({
  isOpen,
  onClose,
  products
}) => {
  const [selectedProductIdValue, setSelectedProductId] = useState<string>('')
  const [selectedProductOption, setSelectedProductOption] = useState<Product | null>(null)
  const selectedProductId = products.some((product) => product.id === selectedProductIdValue)
    ? selectedProductIdValue
    : selectedProductOption?.id === selectedProductIdValue
      ? selectedProductIdValue
      : (products[0]?.id ?? '')
  const [widthMm, setWidthMm] = useState<number>(50)
  const [heightMm, setHeightMm] = useState<number>(30)
  const [marginMm, setMarginMm] = useState<number>(3)
  const [copies, setCopies] = useState<number>(10)
  const [includeProductName, setIncludeProductName] = useState<boolean>(true)
  const [includePrice, setIncludePrice] = useState<boolean>(true)
  const [barcodeFormatOverride, setBarcodeFormatOverride] = useState<BarcodeFormat | null>(null)
  const [printerName, setPrinterName] = useState('')
  const [barcodeLoad, setBarcodeLoad] = useState<{
    productId: string
    barcodes: ProductBarcode[]
    error: string | null
  } | null>(null)
  const [selectedBarcodeIdValue, setSelectedBarcodeId] = useState('')
  const [barcodePreview, setBarcodePreview] = useState<{
    key: string
    svg: string
    error: string | null
  }>({ key: '', svg: '', error: null })
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [isPrinting, setIsPrinting] = useState(false)
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)

  const selectedProduct =
    products.find((p) => p.id === selectedProductId) ??
    (selectedProductOption?.id === selectedProductId ? selectedProductOption : undefined) ??
    products[0]
  const productBarcodes =
    barcodeLoad && barcodeLoad.productId === selectedProduct?.id ? barcodeLoad.barcodes : []
  const isLoadingBarcodes = Boolean(
    isOpen && selectedProductId && barcodeLoad?.productId !== selectedProductId
  )
  const barcodeLoadError = barcodeLoad?.productId === selectedProductId ? barcodeLoad.error : null
  const activeBarcodes = productBarcodes.filter(
    (barcode) => barcode.productId === selectedProduct?.id && barcode.active && !barcode.deleted
  )
  const selectedBarcode =
    activeBarcodes.find((barcode) => barcode.id === selectedBarcodeIdValue) ??
    activeBarcodes.find((barcode) => barcode.isPrimary) ??
    activeBarcodes[0]
  const barcodeValue = selectedBarcode?.barcode ?? selectedProduct?.code ?? ''
  const barcodeFormat = selectedBarcode?.format ?? 'Code128'
  const effectiveBarcodeFormat = barcodeFormatOverride ?? barcodeFormat
  const barcodeValidationError = getProductBarcodeValidationError(
    barcodeValue,
    effectiveBarcodeFormat
  )
  const barcodePreviewKey = `${effectiveBarcodeFormat}:${barcodeValue}`
  const barcodeSvg =
    barcodeValidationError || barcodePreview.key !== barcodePreviewKey ? '' : barcodePreview.svg
  const barcodePreviewError =
    barcodeValidationError ??
    (barcodePreview.key === barcodePreviewKey ? barcodePreview.error : null)

  useEffect(() => {
    if (!isOpen || !selectedProductId) return

    let active = true
    void window.api.productBarcodes
      .list({ productId: selectedProductId, onlyActive: true })
      .then((items) => {
        if (active) setBarcodeLoad({ productId: selectedProductId, barcodes: items, error: null })
      })
      .catch((err: unknown) => {
        if (active) {
          setBarcodeLoad({
            productId: selectedProductId,
            barcodes: [],
            error:
              err instanceof Error ? err.message : 'No se pudieron cargar los códigos de barras.'
          })
        }
      })
    return () => {
      active = false
    }
  }, [isOpen, selectedProductId])

  useEffect(() => {
    if (!isOpen || isLoadingBarcodes) return
    if (barcodeValidationError) return

    let active = true
    void window.api.productBarcodes
      .previewLabel({ barcode: barcodeValue, format: effectiveBarcodeFormat })
      .then((svg) => {
        if (active) setBarcodePreview({ key: barcodePreviewKey, svg, error: null })
      })
      .catch((err: unknown) => {
        if (active) {
          setBarcodePreview({
            key: barcodePreviewKey,
            svg: '',
            error:
              err instanceof Error ? err.message : 'No se pudo generar la vista previa del código.'
          })
        }
      })
    return () => {
      active = false
    }
  }, [
    effectiveBarcodeFormat,
    barcodePreviewKey,
    barcodeValidationError,
    barcodeValue,
    isLoadingBarcodes,
    isOpen
  ])

  if (!isOpen) return null

  const labelInput = (): ProductBarcodeLabelInput => ({
    productId: selectedProduct?.id ?? '',
    barcodeId: selectedBarcode?.id,
    format: effectiveBarcodeFormat,
    printerName: printerName || undefined,
    copies,
    widthMm,
    heightMm,
    marginMm,
    includeProductName,
    includePrice
  })

  const handlePrint = async (): Promise<void> => {
    if (!selectedProduct || isLoadingBarcodes) return
    setActionError(null)
    setActionMessage(null)
    setIsPrinting(true)
    try {
      await window.api.productBarcodes.printLabels(labelInput())
      setActionMessage(
        printerName
          ? `Las etiquetas se enviaron a la impresora ${printerName}.`
          : 'La etiqueta se envió al diálogo de impresión de Windows.'
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudieron imprimir las etiquetas.')
    } finally {
      setIsPrinting(false)
    }
  }

  const handleDownloadPdf = async (): Promise<void> => {
    if (!selectedProduct || isLoadingBarcodes) return
    setActionError(null)
    setActionMessage(null)
    setIsDownloadingPdf(true)
    try {
      const saved = await window.api.productBarcodes.downloadLabelsPdf(labelInput())
      if (saved) setActionMessage('El PDF de etiquetas se guardó correctamente.')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo crear el PDF de etiquetas.')
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-2 sm:p-4 bg-black/40 backdrop-blur-sm animate-backdrop">
      <div className="w-full max-w-2xl max-h-[calc(100vh-1rem)] sm:max-h-[calc(100vh-2rem)] bg-white rounded-[8px] shadow-[0_16px_32px_rgba(0,0,0,0.14)] border border-[#D1D1D1] overflow-hidden animate-modal flex flex-col">
        <BarcodeLabelHeader onClose={onClose} />

        {/* Content: 2 Columns (Config Left, Preview Right) */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Settings Left */}
          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Seleccionar Producto
              </label>
              <ProductSearchSelect
                products={products}
                value={selectedProductId}
                onChange={(id, product) => {
                  setSelectedProductId(id)
                  setSelectedProductOption(product ?? null)
                  setBarcodeFormatOverride(null)
                }}
                label="Seleccionar producto"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-sm focus:border-[#0078D4]"
              />
            </div>

            <BarcodeLabelControls
              productCode={selectedProduct?.code}
              barcodes={activeBarcodes}
              selectedBarcodeId={selectedBarcode?.id}
              barcodeFormat={effectiveBarcodeFormat}
              printerName={printerName}
              widthMm={widthMm}
              heightMm={heightMm}
              marginMm={marginMm}
              copies={copies}
              includeProductName={includeProductName}
              includePrice={includePrice}
              isLoading={isLoadingBarcodes}
              loadError={barcodeLoadError}
              onBarcodeChange={(id) => {
                setSelectedBarcodeId(id)
                setBarcodeFormatOverride(null)
              }}
              onBarcodeFormatChange={(format) =>
                setBarcodeFormatOverride(format === barcodeFormat ? null : format)
              }
              onPrinterChange={setPrinterName}
              onWidthChange={setWidthMm}
              onHeightChange={setHeightMm}
              onMarginChange={setMarginMm}
              onCopiesChange={setCopies}
              onIncludeProductNameChange={setIncludeProductName}
              onIncludePriceChange={setIncludePrice}
            />
          </div>

          <BarcodeLabelPreview
            productName={selectedProduct?.name}
            salePrice={selectedProduct?.salePrice}
            barcodeValue={barcodeValue}
            barcodeSvg={barcodeSvg}
            barcodeFormat={effectiveBarcodeFormat}
            widthMm={widthMm}
            heightMm={heightMm}
            marginMm={marginMm}
            includeProductName={includeProductName}
            includePrice={includePrice}
            isLoading={isLoadingBarcodes}
            error={barcodePreviewError}
          />
        </div>

        <BarcodeLabelActions
          copies={copies}
          canRun={
            Boolean(selectedProduct) &&
            copies >= 1 &&
            copies <= 500 &&
            !isLoadingBarcodes &&
            !barcodeValidationError
          }
          isPrinting={isPrinting}
          isDownloadingPdf={isDownloadingPdf}
          error={actionError}
          message={actionMessage}
          onClose={onClose}
          onPrint={() => void handlePrint()}
          onDownloadPdf={() => void handleDownloadPdf()}
        />
      </div>
    </div>
  )
}

export default BarcodeGeneratorModal

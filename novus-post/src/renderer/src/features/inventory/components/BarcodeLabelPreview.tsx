import React from 'react'
import type { BarcodeFormat } from '@shared/contracts'
import { getBarcodeLabelTypography } from '@shared/lib/product-barcode'
import { useBusinessConfig } from '../../../shared/hooks/useBusinessConfig'
import { formatCurrency } from '../../../shared/lib/currency'

interface BarcodeLabelPreviewProps {
  productName?: string
  salePrice?: number
  barcodeValue: string
  barcodeSvg: string
  barcodeFormat: BarcodeFormat
  widthMm: number
  heightMm: number
  marginMm: number
  includeProductName: boolean
  includePrice: boolean
  isLoading: boolean
  error: string | null
}

export const BarcodeLabelPreview: React.FC<BarcodeLabelPreviewProps> = ({
  productName,
  salePrice,
  barcodeValue,
  barcodeSvg,
  barcodeFormat,
  widthMm,
  heightMm,
  marginMm,
  includeProductName,
  includePrice,
  isLoading,
  error
}) => {
  const { config } = useBusinessConfig()
  const priceText = salePrice === undefined ? '' : formatCurrency(salePrice, config.currency)
  const typography = getBarcodeLabelTypography(
    productName ?? '',
    barcodeValue,
    widthMm,
    heightMm,
    marginMm,
    { includeProductName, includePrice, priceText }
  )
  const previewPxPerMm = Math.min(4.5, 360 / widthMm, 300 / heightMm)
  const barcodePreviewHeight = typography.barcodeHeightMm * previewPxPerMm
  const pointsToPixels = (fontSizePt: number): number => fontSizePt * (25.4 / 72) * previewPxPerMm
  return (
    <div className="flex flex-col items-center justify-center p-5 bg-slate-100 border border-dashed border-slate-300 rounded">
      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
        Vista previa de etiqueta ({widthMm} × {heightMm} mm)
      </span>
      <div
        className="bg-white border-2 border-slate-300 shadow-md flex flex-col items-center justify-center text-center select-none overflow-hidden"
        style={{
          width: `${widthMm * previewPxPerMm}px`,
          height: `${heightMm * previewPxPerMm}px`,
          padding: `${marginMm * previewPxPerMm}px`,
          gap: `${typography.gapMm * previewPxPerMm}px`,
          boxSizing: 'border-box'
        }}
      >
        {includeProductName && (
          <div
            className="font-bold text-slate-800 break-words uppercase overflow-hidden"
            style={{
              width: '100%',
              height: `${typography.productNameHeightMm * previewPxPerMm}px`,
              fontSize: `${pointsToPixels(typography.productNamePt)}px`,
              lineHeight: 1.15,
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: typography.productNameLines
            }}
          >
            {productName}
          </div>
        )}
        <div
          className="flex w-full flex-col items-center"
          style={{ gap: `${typography.gapMm * previewPxPerMm}px` }}
        >
          {isLoading ? (
            <div
              className="w-full flex items-center justify-center gap-1 animate-pulse"
              style={{ height: `${barcodePreviewHeight}px` }}
            >
              {Array.from({ length: 16 }, (_, i) => (
                <div
                  key={i}
                  className="bg-slate-300 h-full rounded-[1px]"
                  style={{ width: i % 3 === 0 ? '4px' : '2px' }}
                />
              ))}
            </div>
          ) : barcodeSvg ? (
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(barcodeSvg)}`}
              alt={`Código de barras ${barcodeValue}`}
              className="block w-full"
              style={{
                height: `${barcodePreviewHeight}px`,
                objectFit:
                  barcodeFormat === 'QR Code' ||
                  barcodeFormat === 'Data Matrix' ||
                  barcodeFormat === 'PDF417'
                    ? 'contain'
                    : 'fill'
              }}
            />
          ) : (
            <span
              className="flex items-center text-[10px] text-slate-400"
              style={{ height: `${barcodePreviewHeight}px` }}
            >
              Vista previa no disponible
            </span>
          )}
          <span
            className="font-mono tracking-widest text-slate-800 overflow-hidden whitespace-nowrap"
            style={{
              width: '100%',
              height: `${typography.barcodeValueHeightMm * previewPxPerMm}px`,
              fontSize: `${pointsToPixels(typography.barcodeValuePt)}px`,
              lineHeight: 1
            }}
          >
            {isLoading ? (
              <span className="inline-block w-24 h-2.5 bg-slate-200 rounded-[2px] animate-pulse" />
            ) : (
              barcodeValue
            )}
          </span>
        </div>
        {includePrice && (
          <div
            className="font-extrabold font-tabular text-[#0078D4] overflow-hidden whitespace-nowrap"
            style={{
              height: `${typography.priceHeightMm * previewPxPerMm}px`,
              fontSize: `${pointsToPixels(typography.pricePt)}px`,
              lineHeight: 1
            }}
          >
            {priceText}
          </div>
        )}
      </div>
      <span className="text-[10px] text-slate-400 mt-3 font-mono">
        Código real · {widthMm} × {heightMm} mm · {barcodeFormat}
      </span>
      {error && (
        <span className="mt-2 text-[10px] text-red-600" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

export default BarcodeLabelPreview

import type { BarcodeFormat } from '@shared/contracts'

export function normalizeScannedBarcode(value: string): string {
  return value
    .trim()
    .replace(/^\][A-Za-z]\d/, '')
    .trim()
}

export function findProductIdByBarcode(
  barcodes: ReadonlyMap<string, string>,
  scannedCode: string
): string | undefined {
  const exact = barcodes.get(scannedCode)
  if (exact) return exact

  const normalized = scannedCode.toLocaleUpperCase()
  let match: string | undefined
  for (const [barcode, productId] of barcodes) {
    if (barcode.toLocaleUpperCase() !== normalized) continue
    if (match && match !== productId) return undefined
    match = productId
  }
  return match
}

export const PRODUCT_BARCODE_FORMATS: readonly BarcodeFormat[] = [
  'EAN-13',
  'EAN-8',
  'UPC-A',
  'UPC-E',
  'Code128',
  'Code39',
  'Code93',
  'Codabar',
  'ITF',
  'ITF-14',
  'MSI',
  'QR Code',
  'Data Matrix',
  'PDF417',
  'OTRO'
]

export interface BarcodeLabelTypography {
  scale: number
  productNamePt: number
  barcodeValuePt: number
  pricePt: number
  productNameHeightMm: number
  barcodeHeightMm: number
  barcodeValueHeightMm: number
  priceHeightMm: number
  gapMm: number
  productNameLines: number
}

export interface BarcodeLabelTypographyOptions {
  includeProductName?: boolean
  includePrice?: boolean
  priceText?: string
}

export function getBarcodeLabelTypography(
  productName: string,
  barcodeValue: string,
  widthMm: number,
  heightMm: number,
  marginMm: number,
  options: BarcodeLabelTypographyOptions = {}
): BarcodeLabelTypography {
  const pointsToMillimeters = 25.4 / 72
  const printableWidthMm = Math.max(0.1, widthMm - marginMm * 2)
  const printableHeightMm = Math.max(0.1, heightMm - marginMm * 2)
  const scale = Math.max(0.35, Math.sqrt((printableWidthMm / 46) * (printableHeightMm / 26)))
  const includeProductName = options.includeProductName ?? true
  const includePrice = options.includePrice ?? true
  const nameLength = Array.from(productName.trim()).length
  const nameBasePt = 12 * scale
  let productNameLines = 0
  let productNamePt = 0
  if (includeProductName) {
    let minimumPt = 0
    let maximumPt = nameBasePt
    for (let iteration = 0; iteration < 24; iteration += 1) {
      const candidatePt = (minimumPt + maximumPt) / 2
      const charactersPerLine = Math.max(
        1,
        Math.floor(printableWidthMm / (candidatePt * pointsToMillimeters * 0.52))
      )
      const estimatedLines = Math.max(1, Math.ceil(Math.max(1, nameLength) / charactersPerLine))
      const nameHeightMm = estimatedLines * candidatePt * pointsToMillimeters * 1.15
      if (estimatedLines <= 3 && nameHeightMm <= printableHeightMm * 0.28) {
        productNamePt = candidatePt
        productNameLines = estimatedLines
        minimumPt = candidatePt
      } else {
        maximumPt = candidatePt
      }
    }
  }
  const barcodeValueLength = Math.max(1, Array.from(barcodeValue.trim()).length)
  const barcodeValuePt = Math.min(
    14 * scale,
    printableWidthMm / (barcodeValueLength * pointsToMillimeters * 0.62)
  )
  const priceText = options.priceText ?? '$0.00'
  const priceLength = Math.max(1, Array.from(priceText).length)
  const pricePt = includePrice
    ? Math.min(18 * scale, printableWidthMm / (priceLength * pointsToMillimeters * 0.58))
    : 0
  const gapMm = Math.min(printableHeightMm * 0.025, Math.max(0.35, scale * 0.45))
  const gapCount = 1 + (includeProductName ? 1 : 0) + (includePrice ? 1 : 0)
  const gapHeightMm = gapMm * gapCount
  const nameHeightMm = productNamePt * pointsToMillimeters * 1.15 * productNameLines
  const valueHeightMm = barcodeValuePt * pointsToMillimeters * 1.2
  const priceHeightMm = pricePt * pointsToMillimeters * 1.2
  const textHeightMm = nameHeightMm + valueHeightMm + priceHeightMm
  const minimumBarcodeHeightMm = printableHeightMm * 0.3
  const availableTextHeightMm = Math.max(
    0,
    printableHeightMm - minimumBarcodeHeightMm - gapHeightMm
  )
  const fitScale = textHeightMm > availableTextHeightMm ? availableTextHeightMm / textHeightMm : 1
  const fittedNamePt = productNamePt * fitScale
  const fittedValuePt = barcodeValuePt * fitScale
  const fittedPricePt = pricePt * fitScale
  const fittedNameHeightMm = nameHeightMm * fitScale
  const fittedValueHeightMm = valueHeightMm * fitScale
  const fittedPriceHeightMm = priceHeightMm * fitScale

  return {
    scale,
    productNamePt: fittedNamePt,
    barcodeValuePt: fittedValuePt,
    pricePt: fittedPricePt,
    productNameHeightMm: fittedNameHeightMm,
    barcodeHeightMm: Math.max(
      0,
      printableHeightMm -
        fittedNameHeightMm -
        fittedValueHeightMm -
        fittedPriceHeightMm -
        gapHeightMm
    ),
    barcodeValueHeightMm: fittedValueHeightMm,
    priceHeightMm: fittedPriceHeightMm,
    gapMm,
    productNameLines
  }
}

const BARCODE_RE = /^[0-9A-Za-z-]+$/

function hasValidGs1CheckDigit(value: string): boolean {
  const digits = value.slice(0, -1).split('').map(Number)
  const firstWeight = digits.length % 2 === 0 ? 1 : 3
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (index % 2 ? 4 - firstWeight : firstWeight),
    0
  )
  return (10 - (sum % 10)) % 10 === Number(value.at(-1))
}

function hasValidUpceCheckDigit(value: string): boolean {
  if (!/^[01]\d{7}$/.test(value)) return false

  const [numberSystem, first, second, third, fourth, fifth, last, checkDigit] = value
  let upcaData: string
  if (last === '0' || last === '1' || last === '2') {
    upcaData = `${numberSystem}${first}${second}${last}0000${third}${fourth}${fifth}`
  } else if (last === '3') {
    upcaData = `${numberSystem}${first}${second}${third}00000${fourth}${fifth}`
  } else if (last === '4') {
    upcaData = `${numberSystem}${first}${second}${third}${fourth}00000${fifth}`
  } else {
    upcaData = `${numberSystem}${first}${second}${third}${fourth}${fifth}0000${last}`
  }
  return hasValidGs1CheckDigit(`${upcaData}${checkDigit}`)
}

function isValidFormatValue(value: string, format: BarcodeFormat): boolean {
  if (format === 'EAN-13') return /^\d{13}$/.test(value) && hasValidGs1CheckDigit(value)
  if (format === 'EAN-8') return /^\d{8}$/.test(value) && hasValidGs1CheckDigit(value)
  if (format === 'UPC-A') return /^\d{12}$/.test(value) && hasValidGs1CheckDigit(value)
  if (format === 'UPC-E') return hasValidUpceCheckDigit(value)
  if (format === 'ITF-14') return /^\d{14}$/.test(value) && hasValidGs1CheckDigit(value)
  if (format === 'Code39') return /^[0-9A-Z.$/+% -]+$/.test(value)
  if (format === 'Code93') return /^[0-9A-Z.$/+% -]+$/.test(value)
  if (format === 'Codabar') return /^[ABCD][0-9$+./:-]+[ABCD]$/.test(value)
  if (format === 'ITF') return /^\d{2,}$/.test(value) && value.length % 2 === 0
  if (format === 'MSI') return /^\d+$/.test(value)
  if (format === 'Code128') return /^[\x20-\x7E]+$/.test(value)
  if (format === 'QR Code' || format === 'Data Matrix' || format === 'PDF417') {
    return (
      value.length <= 2048 &&
      Array.from(value).every((character) => {
        const codePoint = character.codePointAt(0) ?? 0
        return codePoint >= 0x20 && codePoint !== 0x7f
      })
    )
  }
  return BARCODE_RE.test(value)
}

export function getProductBarcodeValidationError(
  value: string,
  format: BarcodeFormat
): string | null {
  if (!PRODUCT_BARCODE_FORMATS.includes(format)) {
    return 'Formato de código de barras no válido'
  }
  const normalizedValue = value.trim()
  if (!normalizedValue) return 'El código de barras es obligatorio'
  if (!isValidFormatValue(normalizedValue, format)) {
    const detail = isGs1Format(format) ? ' (revise la longitud y el dígito verificador)' : ''
    return `El código no es válido para el formato ${format}${detail}`
  }
  return null
}

function isGs1Format(format: BarcodeFormat): boolean {
  return (
    format === 'EAN-13' ||
    format === 'EAN-8' ||
    format === 'UPC-A' ||
    format === 'UPC-E' ||
    format === 'ITF-14'
  )
}

/**
 * Infiere el formato más probable de un código leído por un escáner.
 *
 * Los formatos GS1 se distinguen por su longitud (y se validan después con el
 * dígito verificador). Para códigos internos se prefiere Code39 cuando el valor
 * usa su alfabeto restringido y Code128 cuando contiene caracteres de texto.
 * Devuelve `null` si no hay contenido.
 */
export function detectBarcodeFormat(value: string): BarcodeFormat | null {
  const code = value.trim()
  if (!code) return null

  if (/^\d{13}$/.test(code)) return 'EAN-13'
  if (/^\d{8}$/.test(code)) return 'EAN-8'
  if (/^\d{12}$/.test(code)) return 'UPC-A'
  if (/^\d{14}$/.test(code)) return 'ITF-14'

  if (/^[0-9A-Z.$/+% -]+$/.test(code) && /[A-Z.$/+%-]/.test(code)) return 'Code39'
  if (/^[\x20-\x7E]+$/.test(code)) return 'Code128'
  return 'OTRO'
}

/** Escapa los comodines de `LIKE` para buscar códigos de barras literalmente. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

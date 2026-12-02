import type { BarcodeFormat } from '@shared/contracts'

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
}

export function getBarcodeLabelTypography(
  productName: string,
  widthMm: number,
  heightMm: number,
  marginMm: number
): BarcodeLabelTypography {
  const scale = Math.max(0.55, Math.min(2.4, Math.sqrt((widthMm / 50) * (heightMm / 30))))
  const productNameBasePt = 7 * scale
  const printableWidthMm = Math.max(8, widthMm - marginMm * 2)
  const printableHeightMm = Math.max(1, heightMm - marginMm * 2)
  const charactersPerLine = Math.max(8, Math.floor(printableWidthMm * (5.4 / productNameBasePt)))
  const estimatedLines = Math.max(1, Math.ceil(Array.from(productName).length / charactersPerLine))
  const maximumLines = Math.max(
    1,
    Math.floor((printableHeightMm * 0.25) / (productNameBasePt * 0.3528))
  )

  return {
    scale,
    productNamePt: Math.max(
      2 * scale,
      Math.min(productNameBasePt, (maximumLines / estimatedLines) * productNameBasePt)
    ),
    barcodeValuePt: 9 * scale,
    pricePt: 12 * scale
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

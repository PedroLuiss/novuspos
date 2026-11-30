/**
 * Interpreta el texto escrito por el usuario usando `.` o `,` como separador decimal.
 * Si hay más de un separador, el último es el decimal y los anteriores son de miles:
 * `1.234,56` y `1,234.56` → `1234.56`; `1234,5` → `1234.5`.
 */
export function parseCurrencyDraft(draft: string): number | null {
  const cleaned = draft.replace(/[^\d.,-]/g, '')
  if (cleaned === '' || cleaned === '-') return null

  const negative = cleaned.startsWith('-')
  const body = negative ? cleaned.slice(1) : cleaned
  const matches = [...body.matchAll(/[.,]/g)]
  if (matches.length === 0) {
    const parsed = Number(body)
    return Number.isFinite(parsed) ? (negative ? -parsed : parsed) : null
  }

  const lastIndex = matches[matches.length - 1].index ?? 0
  const integerPart = body.slice(0, lastIndex).replace(/[.,]/g, '')
  const decimalPart = body.slice(lastIndex + 1).replace(/[.,]/g, '')
  const normalized = `${integerPart || '0'}.${decimalPart}`
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? (negative ? -parsed : parsed) : null
}

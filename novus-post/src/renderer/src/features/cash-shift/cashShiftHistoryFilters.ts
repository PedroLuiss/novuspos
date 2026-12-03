import type {
  CashShiftHistoryDateRange,
  CashShiftHistoryDifferenceFilter
} from './components/CashShiftHistoryFilters'

export function isWithinDateRange(
  date: string | undefined,
  range: CashShiftHistoryDateRange
): boolean {
  if (range === 'ALL') return true
  if (!date) return false

  const timestamp = new Date(date).getTime()
  if (!Number.isFinite(timestamp)) return false

  const start = new Date()
  start.setHours(0, 0, 0, 0)
  if (range === '7D') start.setDate(start.getDate() - 6)
  if (range === '30D') start.setDate(start.getDate() - 29)
  return timestamp >= start.getTime()
}

export function matchesDifference(
  difference: number | undefined,
  filter: CashShiftHistoryDifferenceFilter
): boolean {
  if (filter === 'ALL') return true
  if (filter === 'BALANCED') return difference === 0
  if (filter === 'SHORTFALL') return difference !== undefined && difference < 0
  if (filter === 'SURPLUS') return difference !== undefined && difference > 0
  return difference === undefined
}

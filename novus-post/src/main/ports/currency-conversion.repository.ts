import type { CurrencyCode } from '@shared/contracts'

export interface CurrencyConversion {
  fromCurrency: CurrencyCode
  toCurrency: CurrencyCode
  fromRateToVes: number
  toRateToVes: number
  multiplier: number
  changedAt: string
  changedBy: string
}

export interface CurrencyConversionRepository {
  hasOpenCashShift(): boolean
  /** Nombres de las cajas con turno abierto, para informar al usuario. */
  listOpenCashShiftStations(): string[]
  convertOperationalAmounts(conversion: CurrencyConversion): void
}

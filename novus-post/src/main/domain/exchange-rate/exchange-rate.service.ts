import type {
  CurrencyVesExchangeRate,
  ExchangeRateCurrency,
  EurVesExchangeRate,
  UsdVesExchangeRate
} from '@shared/contracts'
import type {
  CachedExchangeRate,
  ExchangeRateRepository
} from '../../ports/exchange-rate.repository'
import type { ExchangeRateSource } from '../../ports/exchange-rate.source'

/**
 * El BCV no publica tasas los fines de semana ni feriados, por lo que la última
 * tasa oficial puede tener varios días sin cambiar y seguir siendo válida.
 * Solo se considera desactualizada si supera este plazo.
 */
const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000

export class ExchangeRateService {
  constructor(
    private readonly repository: ExchangeRateRepository,
    private readonly source: ExchangeRateSource
  ) {}

  async getUsdVes(): Promise<UsdVesExchangeRate> {
    return { ...(await this.getCurrencyVes('USD')), currency: 'USD' }
  }

  async getEurVes(): Promise<EurVesExchangeRate> {
    return { ...(await this.getCurrencyVes('EUR')), currency: 'EUR' }
  }

  async getCurrencyVes(currency: ExchangeRateCurrency): Promise<CurrencyVesExchangeRate> {
    let latest: CachedExchangeRate
    try {
      latest = await this.source.fetchBcvRate(currency)
      this.repository.saveBcvRate(currency, latest)
      // La API respondió: es la última tasa oficial publicada, aunque su fecha
      // corresponda al último día hábil (viernes). No se marca como desactualizada.
      return this.toContract(currency, latest.rate, latest.updatedAt)
    } catch (error) {
      const cached = this.repository.getBcvRate(currency)
      if (!cached) {
        const detail = error instanceof Error ? ` ${error.message}` : ''
        throw new Error(
          `No hay una tasa BCV ${currency}/VES guardada y no se pudo consultar la API.${detail}`
        )
      }
      return this.toContract(currency, cached.rate, cached.updatedAt)
    }
  }

  private toContract(
    currency: ExchangeRateCurrency,
    rate: number,
    updatedAt: string
  ): CurrencyVesExchangeRate {
    const timestamp = Date.parse(updatedAt)
    return {
      currency,
      rate,
      updatedAt,
      source: 'BCV',
      isStale: !Number.isFinite(timestamp) || Date.now() - timestamp > STALE_AFTER_MS
    }
  }
}

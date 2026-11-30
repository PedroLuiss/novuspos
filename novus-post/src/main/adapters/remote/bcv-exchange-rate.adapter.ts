import type { ExchangeRateSource } from '../../ports/exchange-rate.source'
import type { CachedExchangeRate } from '../../ports/exchange-rate.repository'
import type { ExchangeRateCurrency } from '@shared/contracts'

interface BcvRateResponse {
  moneda?: unknown
  fuente?: unknown
  promedio?: unknown
  venta?: unknown
  fechaActualizacion?: unknown
}

/**
 * Consulta la tasa oficial BCV mediante la API pública de DolarApi (siempre HTTPS).
 * Si el endpoint por moneda falla, usa el listado completo como respaldo. Las tasas
 * oficiales no se publican los fines de semana ni feriados, por lo que la fecha
 * devuelta puede ser la del último día hábil.
 */
export class BcvExchangeRateAdapter implements ExchangeRateSource {
  private readonly endpoints: readonly string[]

  constructor() {
    this.endpoints = [
      'https://ve.dolarapi.com/v1/{resource}/oficial',
      'https://ve.dolarapi.com/v1/dolares'
    ]
  }

  async fetchBcvRate(currency: ExchangeRateCurrency): Promise<CachedExchangeRate> {
    const errors: string[] = []
    for (const endpoint of this.endpoints) {
      try {
        return await this.fetchFrom(endpoint, currency)
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error))
      }
    }
    throw new Error(`No se pudo consultar la tasa BCV ${currency}/VES: ${errors.join('; ')}`)
  }

  private async fetchFrom(
    endpoint: string,
    currency: ExchangeRateCurrency
  ): Promise<CachedExchangeRate> {
    const resource = currency === 'USD' ? 'dolares' : 'euros'
    const url = endpoint.replace('{resource}', resource)
    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' }
    })
    if (!response.ok) {
      throw new Error(`La API BCV respondió con estado ${response.status}.`)
    }

    const payload = (await response.json()) as BcvRateResponse | BcvRateResponse[]
    const data = Array.isArray(payload)
      ? payload.find((item) => item.moneda === currency && item.fuente === 'oficial')
      : payload
    if (!data) {
      throw new Error(`La API BCV no devolvió la tasa oficial ${currency}/VES.`)
    }

    const rawRate = data.promedio ?? data.venta
    const rate = Number(rawRate)
    const updatedAt = typeof data.fechaActualizacion === 'string' ? data.fechaActualizacion : ''
    const timestamp = Date.parse(updatedAt)

    if (
      data.moneda !== currency ||
      data.fuente !== 'oficial' ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      !Number.isFinite(timestamp)
    ) {
      throw new Error(`La API BCV devolvió una tasa ${currency}/VES con formato inválido.`)
    }

    return { rate, updatedAt: new Date(timestamp).toISOString() }
  }
}

import { type Currency } from './types'

export type RateSource = 'live' | 'fallback'

export type ExchangeRates = {
  rates: Record<Currency, number>
  source: RateSource
  /** Fecha de la tasa en vivo. Nula cuando se usa el respaldo. */
  updatedAt: string | null
}

/** Respaldo si la consulta falla, tarda o no hay conexión. */
export const FALLBACK_USD_RATES: Record<Currency, number> = {
  NIO: 36.62,
  GTQ: 7.72,
}

export const FALLBACK_EXCHANGE: ExchangeRates = {
  rates: FALLBACK_USD_RATES,
  source: 'fallback',
  updatedAt: null,
}

const ENDPOINT = 'https://open.er-api.com/v6/latest/USD'
const CACHE_KEY = 'tizo-tasas-usd'
const CACHE_TTL_MS = 12 * 60 * 60 * 1000
const TIMEOUT_MS = 4_000

type CachedRates = {
  savedAt: number
  updatedAt: string
  rates: Record<Currency, number>
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function readCache(): ExchangeRates | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as CachedRates
    if (
      !cached ||
      typeof cached.savedAt !== 'number' ||
      Date.now() - cached.savedAt > CACHE_TTL_MS ||
      typeof cached.updatedAt !== 'string' ||
      !isPositive(cached.rates?.NIO) ||
      !isPositive(cached.rates?.GTQ)
    ) {
      return null
    }
    return {
      rates: { NIO: cached.rates.NIO, GTQ: cached.rates.GTQ },
      source: 'live',
      updatedAt: cached.updatedAt,
    }
  } catch {
    return null
  }
}

function writeCache(exchange: ExchangeRates) {
  if (exchange.source !== 'live' || !exchange.updatedAt) return
  try {
    const cached: CachedRates = {
      savedAt: Date.now(),
      updatedAt: exchange.updatedAt,
      rates: exchange.rates,
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cached))
  } catch {
    // Sin almacenamiento, la próxima visita vuelve a consultar.
  }
}

/** Lectura síncrona para la exportación: caché vigente o respaldo. */
export function peekExchangeRates(): ExchangeRates {
  return readCache() ?? FALLBACK_EXCHANGE
}

export async function loadExchangeRates(): Promise<ExchangeRates> {
  const cached = readCache()
  if (cached) return cached

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(ENDPOINT, { signal: controller.signal })
    if (!response.ok) return FALLBACK_EXCHANGE

    const payload = (await response.json()) as {
      result?: string
      time_last_update_utc?: string
      rates?: { NIO?: unknown; GTQ?: unknown }
    }
    const nio = payload.rates?.NIO
    const gtq = payload.rates?.GTQ
    if (
      payload.result !== 'success' ||
      !payload.time_last_update_utc ||
      !isPositive(nio) ||
      !isPositive(gtq)
    ) {
      return FALLBACK_EXCHANGE
    }

    const live: ExchangeRates = {
      rates: { NIO: nio, GTQ: gtq },
      source: 'live',
      updatedAt: payload.time_last_update_utc,
    }
    writeCache(live)
    return live
  } catch {
    return FALLBACK_EXCHANGE
  } finally {
    window.clearTimeout(timer)
  }
}

const rateFormat = new Intl.NumberFormat('es-NI', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})

export function formatRateLegend(exchange: ExchangeRates) {
  const pair = `1 USD = ${rateFormat.format(exchange.rates.NIO)} NIO y ${rateFormat.format(exchange.rates.GTQ)} GTQ`
  if (exchange.source !== 'live' || !exchange.updatedAt) {
    return `Tasas referenciales: ${pair}.`
  }

  const updated = new Date(exchange.updatedAt)
  const when = Number.isNaN(updated.getTime())
    ? exchange.updatedAt
    : new Intl.DateTimeFormat('es-NI', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(updated)

  return `Tasas vigentes: ${pair}. Actualizado el ${when.replace(/\.$/, '')}.`
}

import { FALLBACK_USD_RATES } from './exchange-rates'
import { type Currency } from './types'
import { formatMoney } from './utils'

export type CurrencyMode = 'local' | 'usd'

/**
 * Redondea a centavos por país. Así el total regional es la suma exacta de lo
 * que se ve en pantalla y no difiere por un centavo.
 */
export function toUsd(
  value: number,
  currency: Currency,
  rates: Record<Currency, number> = FALLBACK_USD_RATES
) {
  const rate = rates[currency] || FALLBACK_USD_RATES[currency]
  return Math.round(((Number(value) || 0) / rate) * 100) / 100
}

export function regionalUsd(
  amounts: Record<Currency, number>,
  rates: Record<Currency, number> = FALLBACK_USD_RATES
) {
  return toUsd(amounts.NIO, 'NIO', rates) + toUsd(amounts.GTQ, 'GTQ', rates)
}

const usdFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatUsd(value: number) {
  return `US$${usdFormat.format(value)}`
}

export function formatAmount(
  value: number,
  currency: Currency,
  mode: CurrencyMode,
  rates: Record<Currency, number> = FALLBACK_USD_RATES
) {
  return mode === 'usd'
    ? formatUsd(toUsd(value, currency, rates))
    : formatMoney(value, currency)
}

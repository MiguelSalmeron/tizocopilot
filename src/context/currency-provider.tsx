import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getCookie, setCookie } from '@/lib/cookies'
import { type CurrencyMode } from '@/features/triage/currency'
import {
  FALLBACK_EXCHANGE,
  loadExchangeRates,
  peekExchangeRates,
  type ExchangeRates,
} from '@/features/triage/exchange-rates'

const CURRENCY_COOKIE_NAME = 'tizo-moneda'
const CURRENCY_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 año

type CurrencyContextValue = {
  mode: CurrencyMode
  setMode: (mode: CurrencyMode) => void
  exchange: ExchangeRates
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

/** La elección se comparte entre la bandeja y ROI, y sobrevive a la recarga. */
export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<CurrencyMode>(() =>
    getCookie(CURRENCY_COOKIE_NAME) === 'usd' ? 'usd' : 'local'
  )
  const [exchange, setExchange] = useState<ExchangeRates>(() =>
    typeof window === 'undefined' ? FALLBACK_EXCHANGE : peekExchangeRates()
  )

  const setMode = useCallback((next: CurrencyMode) => {
    setCookie(CURRENCY_COOKIE_NAME, next, CURRENCY_COOKIE_MAX_AGE)
    setModeState(next)
  }, [])

  useEffect(() => {
    let active = true
    void loadExchangeRates().then((next) => {
      if (active) setExchange(next)
    })
    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({ mode, setMode, exchange }),
    [mode, setMode, exchange]
  )

  return <CurrencyContext value={value}>{children}</CurrencyContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency() {
  const context = useContext(CurrencyContext)

  if (!context)
    throw new Error('useCurrency debe usarse dentro de CurrencyProvider')

  return context
}

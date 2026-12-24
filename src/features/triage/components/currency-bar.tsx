import { cn } from '@/lib/utils'
import { useCurrency } from '@/context/currency-provider'
import { Figure } from '@/components/figure'
import { formatUsd, regionalUsd, type CurrencyMode } from '../currency'
import { formatRateLegend } from '../exchange-rates'
import { type Currency } from '../types'

const MODES: { mode: CurrencyMode; label: string }[] = [
  { mode: 'local', label: 'Moneda local' },
  { mode: 'usd', label: 'Equivalente en USD' },
]

type CurrencyBarProps = {
  /** Sin valor mientras cargan los datos: no se anuncia un total en cero. */
  safe?: Record<Currency, number>
  verifying?: Record<Currency, number>
}

/** Interruptor de moneda y, en USD, el total regional con sus tasas. */
export function CurrencyBar({ safe, verifying }: CurrencyBarProps) {
  const { mode, setMode, exchange } = useCurrency()

  return (
    <div className='flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3'>
      <div aria-live='polite' className='text-xs text-muted-foreground'>
        {mode === 'usd' ? (
          <>
            {safe ? (
              <p className='flex flex-wrap items-baseline gap-x-2 text-sm'>
                <span className='font-medium text-foreground'>
                  Total regional protegido neto
                </span>
                <Figure
                  value={formatUsd(regionalUsd(safe, exchange.rates))}
                  className='text-lg leading-tight font-bold text-success-ink'
                />
                {verifying ? (
                  <span className='flex items-baseline gap-1.5'>
                    en verificación
                    <Figure
                      value={formatUsd(regionalUsd(verifying, exchange.rates))}
                      className='font-semibold text-warning-ink'
                    />
                  </span>
                ) : null}
              </p>
            ) : null}
            <p className='tabular-nums'>{formatRateLegend(exchange)}</p>
          </>
        ) : (
          <p>NIO y GTQ se muestran por separado y no se suman.</p>
        )}
      </div>

      <div
        role='group'
        aria-label='Moneda de las tarjetas'
        className='flex rounded-lg border bg-muted p-0.5'
      >
        {MODES.map((option) => (
          <button
            key={option.mode}
            type='button'
            aria-pressed={mode === option.mode}
            onClick={() => setMode(option.mode)}
            className={cn(
              'h-7 rounded-md px-2.5 text-xs font-medium whitespace-nowrap outline-hidden transition-[background-color,color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring',
              mode === option.mode
                ? 'bg-card text-foreground shadow-button'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

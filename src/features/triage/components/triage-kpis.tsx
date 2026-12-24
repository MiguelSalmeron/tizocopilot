import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { useCurrency } from '@/context/currency-provider'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Figure } from '@/components/figure'
import { COUNTRIES, COUNTRY_LABELS, LANE_LABELS } from '../constants'
import { formatAmount } from '../currency'
import {
  type Country,
  type Currency,
  type Lane,
  type RoiVerifiedSummary,
  type TriageRow,
} from '../types'
import {
  computeRoiTotals,
  computeShift,
  formatNumber,
  type ShiftSummary,
} from '../utils'
import { CountryMark } from './country-mark'
import { CurrencyBar } from './currency-bar'

const GRID_CLASS =
  'grid gap-4 @2xl/content:grid-cols-2 @5xl/content:grid-cols-[1.3fr_1fr_1fr]'
const SHIFT_SPAN_CLASS = '@2xl/content:col-span-2 @5xl/content:col-span-1'

const LANE_SEGMENTS: { lane: Lane; className: string }[] = [
  { lane: 'rapido', className: 'bg-primary dark:bg-primary-ink' },
  { lane: 'escalacion', className: 'bg-danger' },
  { lane: 'sin_analizar', className: 'bg-neutral' },
  { lane: 'verificacion', className: 'bg-warning' },
  { lane: 'cerrada', className: 'bg-success' },
]

type TriageKpisProps = {
  rows: TriageRow[]
  roi: RoiVerifiedSummary[]
  /** Órdenes rescatadas en esta sesión, por país: cada alza dispara el destello. */
  rescuedCount: Record<Country, number>
}

export function TriageKpis({ rows, roi, rescuedCount }: TriageKpisProps) {
  const totals = useMemo(() => computeRoiTotals(roi), [roi])
  const shift = useMemo(() => computeShift(rows), [rows])

  return (
    <section aria-label='Resumen del turno' className='flex flex-col gap-4'>
      <CurrencyBar safe={totals.safe} verifying={totals.verifying} />
      <div className={GRID_CLASS}>
        <ShiftCard shift={shift} minutesSaved={totals.minutesSaved} />
        {COUNTRIES.map(({ code, currency }, index) => (
          <CountryCard
            key={code}
            country={code}
            currency={currency}
            pending={shift.byCountry[code].pending}
            urgent={shift.byCountry[code].urgent}
            safe={totals.safe[currency]}
            verifying={totals.verifying[currency]}
            flashKey={rescuedCount[code]}
            delay={(index + 1) * 60}
          />
        ))}
      </div>
    </section>
  )
}

export function TriageKpisSkeleton() {
  return (
    <div className='flex flex-col gap-4'>
      <CurrencyBar />
      <div className={GRID_CLASS}>
        <Skeleton className={cn('h-52 rounded-xl', SHIFT_SPAN_CLASS)} />
        <Skeleton className='h-52 rounded-xl' />
        <Skeleton className='h-52 rounded-xl' />
      </div>
    </div>
  )
}

function ShiftCard({
  shift,
  minutesSaved,
}: {
  shift: ShiftSummary
  minutesSaved: number
}) {
  return (
    <Card
      className={cn(
        'animate-entrada justify-between gap-4 px-5',
        SHIFT_SPAN_CLASS
      )}
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>Estado del turno</h2>
        <div className='flex flex-wrap gap-1.5'>
          <ShiftAlerts shift={shift} />
        </div>
      </div>

      <p className='flex items-baseline gap-2.5'>
        <Figure
          value={formatNumber(shift.pending)}
          className='text-5xl leading-none font-bold tracking-tight'
        />
        <span className='text-sm font-medium text-muted-foreground'>
          {shift.pending === 1
            ? 'incidencia pendiente'
            : 'incidencias pendientes'}
        </span>
      </p>

      <div className='space-y-2.5'>
        <div aria-hidden='true' className='flex h-2 gap-0.5'>
          {LANE_SEGMENTS.map(({ lane, className }) =>
            shift.byLane[lane] ? (
              <span
                key={lane}
                className={cn(
                  'min-w-2 rounded-full transition-[flex-grow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  className
                )}
                style={{ flexGrow: shift.byLane[lane], flexBasis: 0 }}
              />
            ) : null
          )}
        </div>
        <ul className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground'>
          {LANE_SEGMENTS.map(({ lane, className }) => (
            <li key={lane} className='flex items-center gap-1.5'>
              <span
                aria-hidden='true'
                className={cn('size-2 rounded-full', className)}
              />
              {LANE_LABELS[lane]}
              <span className='font-semibold text-foreground tabular-nums'>
                {shift.byLane[lane]}
              </span>
            </li>
          ))}
          <li className='ms-auto'>
            <span className='font-semibold text-foreground tabular-nums'>
              {formatNumber(minutesSaved)} min
            </span>{' '}
            ahorrados
          </li>
        </ul>
      </div>
    </Card>
  )
}

/**
 * Sin prioridad alta no equivale a "todo en orden" si quedan incidencias sin
 * analizar: su prioridad todavía no se conoce y hay que decirlo.
 */
function ShiftAlerts({ shift }: { shift: ShiftSummary }) {
  if (!shift.urgent && !shift.byLane.sin_analizar) {
    return (
      <Badge variant='success' dot>
        Sin urgencias
      </Badge>
    )
  }

  return (
    <>
      {shift.urgent ? (
        <Badge variant='danger' dot>
          {shift.urgent} de prioridad alta
        </Badge>
      ) : null}
      {shift.byLane.sin_analizar ? (
        <Badge variant='info' dot>
          {shift.byLane.sin_analizar} sin analizar
        </Badge>
      ) : null}
    </>
  )
}

type CountryCardProps = {
  country: Country
  currency: Currency
  pending: number
  urgent: number
  safe: number
  verifying: number
  flashKey: number
  delay: number
}

function CountryCard({
  country,
  currency,
  pending,
  urgent,
  safe,
  verifying,
  flashKey,
  delay,
}: CountryCardProps) {
  const { mode, exchange } = useCurrency()

  return (
    <Card
      className='relative isolate animate-entrada justify-between gap-4 px-5'
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Detrás del texto, para que la cifra se lea durante el destello. */}
      {flashKey ? (
        <span
          key={flashKey}
          aria-hidden='true'
          className='pointer-events-none absolute -inset-px -z-10 animate-destello rounded-[inherit] bg-success/30 ring-2 ring-success'
        />
      ) : null}
      <div className='flex items-center gap-2.5'>
        <CountryMark country={country} />
        <h2 className='text-base font-semibold'>{COUNTRY_LABELS[country]}</h2>
        <span className='ms-auto text-xs font-medium text-muted-foreground'>
          {mode === 'usd' ? 'USD' : currency}
        </span>
      </div>

      <dl className='space-y-4'>
        <div>
          <dt className='mb-1 text-xs font-medium text-muted-foreground'>
            Valor protegido neto
          </dt>
          <dd>
            <Figure
              value={formatAmount(safe, currency, mode, exchange.rates)}
              className='text-3xl leading-tight font-bold tracking-tight text-success-ink'
            />
          </dd>
        </div>
        <div className='grid grid-cols-2 gap-3 border-t pt-3'>
          <div>
            <dt className='mb-0.5 text-xs font-medium text-muted-foreground'>
              En verificación
            </dt>
            <dd>
              <Figure
                value={formatAmount(verifying, currency, mode, exchange.rates)}
                className={cn(
                  'text-base font-semibold',
                  verifying > 0 ? 'text-warning-ink' : 'text-muted-foreground'
                )}
              />
            </dd>
          </div>
          <div>
            <dt className='mb-0.5 text-xs font-medium text-muted-foreground'>
              Pendientes
            </dt>
            <dd className='flex items-baseline gap-1.5'>
              <Figure
                value={formatNumber(pending)}
                className='text-base font-semibold'
              />
              {urgent ? (
                <span className='text-xs font-medium text-danger-ink'>
                  {urgent} alta
                </span>
              ) : null}
            </dd>
          </div>
        </div>
      </dl>
    </Card>
  )
}

import { cn } from '@/lib/utils'
import { useCurrency } from '@/context/currency-provider'
import { Card } from '@/components/ui/card'
import { Figure } from '@/components/figure'
import { CountryMark } from '@/features/triage/components/country-mark'
import { COUNTRY_LABELS } from '@/features/triage/constants'
import { formatAmount } from '@/features/triage/currency'
import {
  type Country,
  type Currency,
  type RoiVerifiedSummary,
} from '@/features/triage/types'
import { formatNumber } from '@/features/triage/utils'

type RoiFunnelCardProps = {
  country: Country
  currency: Currency
  summary: RoiVerifiedSummary | undefined
}

/** Las tres etapas del valor de un país, siempre en su propia moneda. */
export function RoiFunnelCard({
  country,
  currency,
  summary,
}: RoiFunnelCardProps) {
  const { mode, exchange } = useCurrency()

  const stages = [
    {
      label: 'Valor en verificación',
      note: 'Mensaje enviado, orden sin resultado final',
      value: Number(summary?.valor_en_verificacion) || 0,
      count: Number(summary?.en_verificacion_count) || 0,
      bar: 'bg-warning',
      text: 'text-warning-ink',
    },
    {
      label: 'Valor Protegido Neto Confirmado',
      note: 'Solo órdenes entregadas, menos compensaciones',
      value: Number(summary?.valor_protegido_neto_confirmado) || 0,
      count: Number(summary?.verificadas_rescatadas_count) || 0,
      bar: 'bg-success',
      text: 'text-success-ink',
    },
    {
      label: 'Valor perdido',
      note: 'Órdenes canceladas después de responder',
      value: Number(summary?.valor_perdido) || 0,
      count: Number(summary?.perdidas_canceladas_count) || 0,
      bar: 'bg-danger',
      text: 'text-danger-ink',
    },
  ]
  const top = Math.max(...stages.map((stage) => stage.value), 0)

  return (
    <Card className='animate-entrada px-5'>
      <div className='flex items-center gap-2.5'>
        <CountryMark country={country} />
        <h2 className='text-base font-semibold'>{COUNTRY_LABELS[country]}</h2>
        <span className='ms-auto text-xs font-medium text-muted-foreground'>
          {mode === 'usd' ? 'USD' : currency}
        </span>
      </div>

      <dl className='space-y-4'>
        {stages.map((stage) => (
          <div key={stage.label}>
            <dt className='text-sm font-medium'>{stage.label}</dt>
            <dd>
              <div className='flex flex-wrap items-baseline justify-between gap-x-4'>
                <Figure
                  value={formatAmount(
                    stage.value,
                    currency,
                    mode,
                    exchange.rates
                  )}
                  className={cn(
                    'text-2xl leading-tight font-bold tracking-tight',
                    stage.value > 0 ? stage.text : 'text-muted-foreground'
                  )}
                />
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {stage.count === 1 ? '1 orden' : `${stage.count} órdenes`}
                </span>
              </div>
              <div
                aria-hidden='true'
                className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted'
              >
                <div
                  className={cn(
                    'h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    stage.bar
                  )}
                  style={{ width: top ? `${(stage.value / top) * 100}%` : 0 }}
                />
              </div>
              <p className='mt-1 text-xs text-muted-foreground'>{stage.note}</p>
            </dd>
          </div>
        ))}
      </dl>

      <dl className='grid grid-cols-2 gap-x-4 gap-y-3.5 border-t pt-4 @lg/content:grid-cols-3'>
        <Metric
          label='Tasa de rescate real'
          value={formatPercent(summary?.tasa_rescate_real_pct)}
        />
        <Metric
          label='Aprobación sin edición'
          value={formatPercent(summary?.tasa_aprobacion_sin_edicion_pct)}
        />
        <Metric
          label='Tiempo real promedio'
          value={formatMinutes(summary?.avg_response_minutes_real)}
        />
        <Metric
          label='Incidencias atendidas'
          value={formatNumber(summary?.incidencias_atendidas)}
        />
        <Metric
          label='Minutos ahorrados'
          value={formatNumber(summary?.minutos_ahorrados_sql)}
        />
        <Metric
          label='Ejecuciones en respaldo'
          value={formatNumber(summary?.fallback_executions_count)}
        />
      </dl>
    </Card>
  )
}

// Sin casos medidos la base devuelve nulo: un "0 %" diría algo que no pasó.
const formatPercent = (value: number | null | undefined) =>
  typeof value === 'number' ? `${formatNumber(value)} %` : '—'

const formatMinutes = (value: number | null | undefined) =>
  typeof value === 'number' ? `${formatNumber(value)} min` : '—'

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className='mb-0.5 text-xs font-medium text-muted-foreground'>
        {label}
      </dt>
      <dd>
        <Figure value={value} className='text-lg font-semibold' />
      </dd>
    </div>
  )
}

import { memo } from 'react'
import { Loader2, PenLine, RotateCw, Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { LANE_LABELS } from '../constants'
import {
  type Lane,
  type OrderOutcome,
  type ReplyDraft,
  type TriageRow,
  type TriageView,
} from '../types'
import {
  checkDraft,
  formatDateTime,
  formatDelay,
  formatMoney,
  initialDraft,
  isAwaitingReply,
  laneOf,
  phoneOf,
} from '../utils'
import { CountryMark } from './country-mark'
import { FollowUp } from './follow-up'
import {
  AnalysisTags,
  PriorityBadge,
  SharedOrderNotice,
  StatusBadge,
} from './incident-badges'
import { OrderEventControl } from './order-event-control'

export type BusyKind = 'reanalyze' | 'dispatch' | 'outcome'

const LANE_HINTS: Record<Lane, string> = {
  rapido: 'Aprobás y se envía con un clic.',
  escalacion: 'Una persona revisa y confirma antes de enviar.',
  sin_analizar: 'Pasan a un carril cuando el copiloto las analiza.',
  verificacion: 'Mensaje enviado; falta saber cómo termina la orden.',
  cerrada: 'Con resultado final de la orden.',
}

const LANE_EMPTY: Record<Lane, string> = {
  rapido: 'Nada listo para aprobar.',
  escalacion: 'Ningún caso espera revisión.',
  sin_analizar: '',
  verificacion: 'Ninguna orden espera verificación.',
  cerrada: 'Todavía no hay incidencias cerradas.',
}

type CardHandlers = {
  onOpen: (id: string) => void
  onReanalyze: (row: TriageRow) => void
  onDispatch: (row: TriageRow, draft: ReplyDraft) => void
  onOutcome: (row: TriageRow, outcome: OrderOutcome) => void
}

type LaneBoardProps = CardHandlers & {
  view: TriageView
  rows: TriageRow[]
  selectedId: string | null
  busy: Record<string, BusyKind>
  drafts: Record<string, ReplyDraft>
  phones: Record<string, string>
  sharedOrders: Set<string>
  arrivedIds: string[]
}

export function LaneBoard({ view, rows, ...props }: LaneBoardProps) {
  const inLane = (lane: Lane) => rows.filter((row) => laneOf(row) === lane)
  const withQueue = view === 'pendientes' || view === 'todas'
  const rest: Lane[] =
    view === 'pendientes'
      ? ['sin_analizar']
      : view === 'todas'
        ? ['sin_analizar', 'verificacion', 'cerrada']
        : view === 'verificacion'
          ? ['verificacion']
          : ['cerrada']

  return (
    <div className='flex flex-col'>
      {withQueue ? (
        <div className='grid grid-cols-1 @4xl/content:grid-cols-2 @4xl/content:divide-x'>
          <LaneSection lane='rapido' rows={inLane('rapido')} {...props} />
          <LaneSection
            lane='escalacion'
            rows={inLane('escalacion')}
            className='border-t @4xl/content:border-t-0'
            {...props}
          />
        </div>
      ) : null}
      {rest.map((lane) => {
        const laneRows = inLane(lane)
        // Junto a los carriles, una sección vacía solo agrega ruido.
        if (withQueue && !laneRows.length) return null
        return (
          <LaneSection
            key={lane}
            lane={lane}
            rows={laneRows}
            wide
            className={withQueue ? 'border-t' : undefined}
            {...props}
          />
        )
      })}
    </div>
  )
}

type LaneSectionProps = Omit<LaneBoardProps, 'view'> & {
  lane: Lane
  wide?: boolean
  className?: string
}

function LaneSection({
  lane,
  rows,
  wide = false,
  className,
  selectedId,
  busy,
  drafts,
  phones,
  sharedOrders,
  arrivedIds,
  ...handlers
}: LaneSectionProps) {
  return (
    <section
      aria-label={LANE_LABELS[lane]}
      className={cn('min-w-0 px-4 py-4 @2xl/content:px-5', className)}
    >
      <header className='mb-3'>
        <h3 className='flex items-baseline gap-2 text-sm font-semibold'>
          {LANE_LABELS[lane]}
          <span className='text-xs font-medium text-muted-foreground tabular-nums'>
            {rows.length}
          </span>
        </h3>
        <p className='text-xs text-muted-foreground'>{LANE_HINTS[lane]}</p>
      </header>
      {rows.length ? (
        <ul
          className={cn(
            'grid grid-cols-1 gap-2.5',
            wide && '@4xl/content:grid-cols-2'
          )}
        >
          {rows.map((row) => (
            <IncidentCard
              key={row.incident_id}
              row={row}
              lane={lane}
              selected={row.incident_id === selectedId}
              busy={busy[row.incident_id]}
              draft={row.action ? drafts[row.action.id] : undefined}
              phone={phoneOf(row, phones)}
              sharedOrder={sharedOrders.has(row.incident_id)}
              arrived={arrivedIds.includes(row.incident_id)}
              {...handlers}
            />
          ))}
        </ul>
      ) : (
        <p className='rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
          {LANE_EMPTY[lane]}
        </p>
      )}
    </section>
  )
}

type IncidentCardProps = CardHandlers & {
  row: TriageRow
  lane: Lane
  selected: boolean
  busy: BusyKind | undefined
  draft: ReplyDraft | undefined
  phone: string
  sharedOrder: boolean
  arrived: boolean
}

// Memoizada: escribir o enviar en una incidencia solo repinta su tarjeta.
const IncidentCard = memo(function IncidentCard({
  row,
  lane,
  selected,
  busy,
  draft,
  phone,
  sharedOrder,
  arrived,
  onOpen,
  onReanalyze,
  onDispatch,
  onOutcome,
}: IncidentCardProps) {
  const { action } = row
  const reply = draft ?? initialDraft(action)
  const pending = lane === 'rapido' || lane === 'escalacion'
  const showStatus = row.incident_status === 'reabierta' || lane === 'cerrada'

  return (
    <li
      className={cn(
        'relative flex flex-col gap-2.5 rounded-lg border bg-card px-3.5 py-3 transition-colors duration-150 hover:border-primary/40',
        selected && 'border-primary/60',
        arrived && 'animate-llegada'
      )}
    >
      <div className='flex items-start gap-2.5'>
        <CountryMark country={row.country} className='mt-px' />
        <div className='min-w-0 flex-1'>
          {/* El área del botón cubre la tarjeta; las acciones van por encima. */}
          <button
            type='button'
            aria-haspopup='dialog'
            className='block max-w-full truncate text-start text-sm font-semibold outline-hidden after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring'
            onClick={() => onOpen(row.incident_id)}
          >
            {row.order_code}
          </button>
          <p className='truncate text-xs text-muted-foreground'>
            {row.merchant_name} · {row.city}
          </p>
        </div>
        <div className='text-end'>
          <p className='text-sm font-semibold tabular-nums'>
            {formatMoney(row.amount, row.currency)}
          </p>
          {lane === 'cerrada' ? null : (
            <p className='text-xs text-muted-foreground tabular-nums'>
              {row.delay_minutes_calc > 0 ? 'Retraso ' : ''}
              {formatDelay(row.delay_minutes_calc)}
            </p>
          )}
        </div>
      </div>

      {sharedOrder ? <SharedOrderNotice /> : null}

      <p className='line-clamp-2 text-sm leading-relaxed'>{row.description}</p>

      {action || showStatus ? (
        <div className='flex flex-wrap items-center gap-1.5'>
          {showStatus ? <StatusBadge row={row} /> : null}
          {action ? (
            <>
              <PriorityBadge action={action} />
              <AnalysisTags action={action} />
            </>
          ) : null}
        </div>
      ) : null}

      {lane === 'rapido' && reply.message ? (
        <div className='rounded-md bg-muted px-3 py-2 text-xs leading-relaxed'>
          <p className='line-clamp-2'>
            <span className='font-medium'>Respuesta: </span>
            {reply.message}
          </p>
        </div>
      ) : null}

      {pending || lane === 'sin_analizar' ? (
        <div className='relative z-10 flex flex-wrap items-center gap-2 self-start'>
          {pending && action ? (
            lane === 'rapido' && checkDraft(reply, action).ready ? (
              <Button
                size='sm'
                disabled={Boolean(busy)}
                aria-label={`Aprobar y enviar la respuesta de ${row.order_code}`}
                onClick={() => onDispatch(row, reply)}
              >
                {busy === 'dispatch' ? (
                  <Loader2 className='animate-spin' />
                ) : (
                  <Send />
                )}
                {busy === 'dispatch' ? 'Enviando…' : 'Aprobar y enviar'}
              </Button>
            ) : (
              <Button
                size='sm'
                variant='outline'
                disabled={Boolean(busy)}
                aria-label={`Revisar la respuesta de ${row.order_code}`}
                onClick={() => onOpen(row.incident_id)}
              >
                <PenLine />
                Revisar y enviar
              </Button>
            )
          ) : null}
          <Button
            size='sm'
            variant={action ? 'ghost' : 'outline'}
            disabled={Boolean(busy)}
            aria-label={`Reanalizar ${row.order_code}`}
            onClick={() => onReanalyze(row)}
          >
            {busy === 'reanalyze' ? (
              <Loader2 className='animate-spin' />
            ) : (
              <RotateCw />
            )}
            {busy === 'reanalyze' ? 'Analizando…' : 'Reanalizar'}
          </Button>
        </div>
      ) : null}

      {isAwaitingReply(row) ? (
        <FollowUp
          row={row}
          phone={phone}
          className='relative z-10 self-start'
        />
      ) : null}

      {lane === 'verificacion' ? (
        <>
          <p className='text-xs text-muted-foreground tabular-nums'>
            Enviado {formatDateTime(row.sent_at)}
            {Number(row.compensation_cost) > 0
              ? ` · Compensación ${formatMoney(row.compensation_cost, row.currency)}`
              : ''}
          </p>
          <OrderEventControl
            className='relative z-10'
            row={row}
            busy={busy === 'outcome'}
            onOutcome={onOutcome}
          />
        </>
      ) : null}
    </li>
  )
})

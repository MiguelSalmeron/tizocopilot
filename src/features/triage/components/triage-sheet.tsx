import { useEffect, useState } from 'react'
import { Loader2, RotateCw, Send, TriangleAlert, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { Figure } from '@/components/figure'
import { COUNTRY_LABELS, REPORTED_BY_LABELS } from '../constants'
import {
  type AgentAction,
  type OrderOutcome,
  type ReplyDraft,
  type TriageRow,
} from '../types'
import {
  checkDraft,
  formatCategory,
  formatDateTime,
  formatDelay,
  formatMoney,
  formatProtocol,
  initialDraft,
  isAwaitingReply,
  laneOf,
  phoneOf,
  type DraftCheck,
} from '../utils'
import { ContactChannels } from './contact-channels'
import { CountryMark } from './country-mark'
import { FollowUp } from './follow-up'
import {
  AnalysisTags,
  PriorityBadge,
  SharedOrderNotice,
  StatusBadge,
} from './incident-badges'
import { type BusyKind } from './lane-board'
import { OrderEventControl } from './order-event-control'

type SheetHandlers = {
  onReanalyze: (row: TriageRow) => void
  onDraftChange: (actionId: string, draft: ReplyDraft) => void
  onDispatch: (row: TriageRow, draft: ReplyDraft) => void
  onOutcome: (row: TriageRow, outcome: OrderOutcome) => void
}

type TriageSheetProps = SheetHandlers & {
  row: TriageRow | null
  busy: Record<string, BusyKind>
  drafts: Record<string, ReplyDraft>
  phones: Record<string, string>
  sharedOrders: Set<string>
  onPhoneChange: (incidentId: string, phone: string) => void
  onOpenChange: (open: boolean) => void
}

export function TriageSheet({
  row,
  busy,
  drafts,
  phones,
  sharedOrders,
  onPhoneChange,
  onOpenChange,
  ...handlers
}: TriageSheetProps) {
  // Conserva la última incidencia para que el panel no se vacíe al cerrarse.
  const [shown, setShown] = useState(row)
  if (row && row !== shown) setShown(row)

  return (
    <Sheet open={row !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='w-full gap-0 outline-hidden sm:max-w-xl'
        // El foco va al panel y no al borrador, que en móvil abriría el teclado.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.target instanceof HTMLElement) event.target.focus()
        }}
        // Enter en un campo nunca envía nada: despachar exige usar el botón.
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            event.target instanceof HTMLInputElement
          ) {
            event.preventDefault()
          }
        }}
      >
        {shown ? (
          <SheetBody
            key={shown.incident_id}
            row={shown}
            busy={busy[shown.incident_id]}
            draft={
              (shown.action && drafts[shown.action.id]) ||
              initialDraft(shown.action)
            }
            phone={phoneOf(shown, phones)}
            sharedOrder={sharedOrders.has(shown.incident_id)}
            onPhoneChange={(phone) => onPhoneChange(shown.incident_id, phone)}
            {...handlers}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

type SheetBodyProps = SheetHandlers & {
  row: TriageRow
  busy: BusyKind | undefined
  draft: ReplyDraft
  phone: string
  sharedOrder: boolean
  onPhoneChange: (phone: string) => void
}

function SheetBody({
  row,
  busy,
  draft,
  phone,
  sharedOrder,
  onPhoneChange,
  onReanalyze,
  onDraftChange,
  onDispatch,
  onOutcome,
}: SheetBodyProps) {
  const { action } = row
  const lane = laneOf(row)
  const pending = lane === 'rapido' || lane === 'escalacion'
  const check = action ? checkDraft(draft, action) : null

  return (
    <>
      <SheetHeader className='gap-3 border-b px-5 py-4'>
        <div className='flex items-center gap-2.5 pe-10'>
          <CountryMark country={row.country} />
          <SheetTitle>{row.order_code}</SheetTitle>
        </div>
        <SheetDescription>
          {row.merchant_name} · {row.city}, {COUNTRY_LABELS[row.country]}
        </SheetDescription>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusBadge
            key={row.incident_status}
            row={row}
            celebrate={row.verification_status === 'verificada_rescatada'}
          />
          {action ? <PriorityBadge action={action} /> : null}
          <Figure
            value={formatMoney(row.amount, row.currency)}
            className='ms-auto text-xl font-bold'
          />
        </div>
        {sharedOrder ? <SharedOrderNotice /> : null}
      </SheetHeader>

      <div className='flex flex-1 flex-col gap-7 overflow-y-auto px-5 py-5'>
        {lane === 'escalacion' ? (
          <Alert variant='destructive'>
            <UserRound />
            <AlertTitle>
              {row.incident_status === 'reabierta'
                ? 'El cliente volvió a reclamar'
                : 'Necesita revisión humana'}
            </AlertTitle>
            <AlertDescription>
              Revisá el mensaje y confirmá el envío antes de que salga.
            </AlertDescription>
          </Alert>
        ) : null}

        {isAwaitingReply(row) ? <FollowUp row={row} phone={phone} /> : null}

        <Section title='Qué pasó'>
          <p className='max-w-[65ch] text-sm leading-relaxed whitespace-pre-wrap'>
            {row.description}
          </p>
        </Section>

        <Section title='Análisis del copiloto'>
          {action ? (
            <Analysis action={action} row={row} />
          ) : (
            <p className='text-sm text-muted-foreground'>
              Esta incidencia todavía no fue analizada. Pulsá Reanalizar para
              obtener protocolo, prioridad y borrador de respuesta.
            </p>
          )}
        </Section>

        {pending && action && check ? (
          <ReplyEditor
            row={row}
            action={action}
            draft={draft}
            check={check}
            disabled={busy === 'dispatch'}
            onChange={(next) => onDraftChange(action.id, next)}
          />
        ) : null}

        {row.sent_message ? <SentMessage row={row} /> : null}

        <Section title='Contacto del cliente'>
          <ContactChannels
            orderCode={row.order_code}
            phone={phone}
            onPhoneChange={onPhoneChange}
            message={
              pending
                ? draft.message
                : lane === 'verificacion'
                  ? row.sent_message
                  : null
            }
          />
        </Section>

        <Section title='Datos de la orden'>
          <dl className='grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm'>
            <Field label='Cliente' value={row.customer_name} />
            <Field label='Repartidor' value={row.courier_name} />
            <Field
              label='Reportado por'
              value={
                REPORTED_BY_LABELS[row.reported_by_type] ?? row.reported_by_type
              }
            />
            <Field
              label='Estado de la orden'
              value={formatCategory(row.order_status)}
            />
            <Field label='Prometido' value={formatDateTime(row.promised_at)} />
            <Field
              label='Retraso'
              value={formatDelay(row.delay_minutes_calc)}
            />
          </dl>
        </Section>
      </div>

      {lane === 'verificacion' ? (
        <SheetFooter className='mt-0 border-t px-5 py-3.5'>
          <OrderEventControl
            row={row}
            busy={busy === 'outcome'}
            onOutcome={onOutcome}
          />
        </SheetFooter>
      ) : null}

      {pending || lane === 'sin_analizar' ? (
        <SheetFooter className='mt-0 flex-row flex-wrap border-t px-5 py-3.5'>
          {pending && check ? (
            <SendActions
              // Editar el mensaje anula una confirmación a medias.
              key={`${draft.message}|${draft.compensation}`}
              row={row}
              draft={draft}
              check={check}
              mustConfirm={lane === 'escalacion'}
              busy={busy}
              onDispatch={onDispatch}
            />
          ) : null}
          <Button
            variant={action ? 'ghost' : 'default'}
            disabled={Boolean(busy)}
            onClick={() => onReanalyze(row)}
          >
            {busy === 'reanalyze' ? (
              <Loader2 className='animate-spin' />
            ) : (
              <RotateCw />
            )}
            {busy === 'reanalyze' ? 'Analizando…' : 'Reanalizar'}
          </Button>
        </SheetFooter>
      ) : null}
    </>
  )
}

/** Lo que tarda en habilitarse la confirmación, más que un doble clic. */
const CONFIRM_DELAY_MS = 500

function SendActions({
  row,
  draft,
  check,
  mustConfirm,
  busy,
  onDispatch,
}: {
  row: TriageRow
  draft: ReplyDraft
  check: DraftCheck
  mustConfirm: boolean
  busy: BusyKind | undefined
  onDispatch: SheetHandlers['onDispatch']
}) {
  const [confirming, setConfirming] = useState(false)
  // "Confirmar envío" aparece justo donde estaba "Aprobar y enviar": sin esta
  // espera, un doble clic confirmaría sin que nadie lea el resumen.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!confirming) return
    const timer = setTimeout(() => setArmed(true), CONFIRM_DELAY_MS)
    return () => {
      clearTimeout(timer)
      setArmed(false)
    }
  }, [confirming])
  const sending = busy === 'dispatch'

  if (confirming) {
    return (
      <div
        role='group'
        aria-label='Confirmar envío'
        className='w-full space-y-3 rounded-lg bg-muted px-4 py-3'
      >
        <p className='text-sm leading-relaxed'>
          Vas a enviar este mensaje a{' '}
          <span className='font-semibold'>{row.customer_name}</span>{' '}
          {check.compensation > 0 ? (
            <>
              con una compensación de{' '}
              <span className='font-semibold'>
                {formatMoney(check.compensation, row.currency)}
              </span>
              .
            </>
          ) : (
            'sin compensación.'
          )}
        </p>
        <div className='flex flex-wrap gap-2'>
          <Button
            disabled={!armed || Boolean(busy)}
            onClick={() => onDispatch(row, draft)}
          >
            {sending ? <Loader2 className='animate-spin' /> : <Send />}
            {sending ? 'Enviando…' : 'Confirmar envío'}
          </Button>
          <Button
            autoFocus
            variant='outline'
            disabled={Boolean(busy)}
            onClick={() => setConfirming(false)}
          >
            Volver
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Button
      disabled={!check.ready || Boolean(busy)}
      onClick={() =>
        mustConfirm ? setConfirming(true) : onDispatch(row, draft)
      }
    >
      {sending ? <Loader2 className='animate-spin' /> : <Send />}
      {sending ? 'Enviando…' : 'Aprobar y enviar'}
    </Button>
  )
}

function ReplyEditor({
  row,
  action,
  draft,
  check,
  disabled,
  onChange,
}: {
  row: TriageRow
  action: AgentAction
  draft: ReplyDraft
  check: DraftCheck
  disabled: boolean
  onChange: (draft: ReplyDraft) => void
}) {
  const max = Number(action.max_compensation_allowed) || 0
  const { placeholder } = check
  const asksForName =
    placeholder !== null && /nombre|cliente/i.test(placeholder)

  return (
    <Section title='Respuesta al cliente'>
      <OrderStrip row={row} action={action} />
      <Textarea
        value={draft.message}
        disabled={disabled}
        onChange={(event) =>
          onChange({ ...draft, message: event.target.value })
        }
        placeholder='El copiloto no devolvió un borrador. Escribí la respuesta acá.'
        className='min-h-28 leading-relaxed'
        aria-label='Mensaje para el cliente'
      />
      {placeholder ? (
        <div className='flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-warning-ink'>
          <p className='flex items-center gap-2'>
            <TriangleAlert aria-hidden='true' className='size-4 shrink-0' />
            Falta completar {placeholder} antes de enviar.
          </p>
          {asksForName ? (
            <Button
              size='sm'
              variant='outline'
              className='text-foreground'
              onClick={() =>
                onChange({
                  ...draft,
                  message: draft.message
                    .split(placeholder)
                    .join(row.customer_name),
                })
              }
            >
              Poner {row.customer_name}
            </Button>
          ) : null}
        </div>
      ) : null}

      {max > 0 ? (
        <div className='mt-1.5 space-y-1.5'>
          <label
            htmlFor='compensation-cost'
            className='block text-sm font-medium'
          >
            Compensación en {row.currency}
          </label>
          <div className='flex flex-wrap items-center gap-2'>
            <Input
              id='compensation-cost'
              type='number'
              inputMode='decimal'
              min={0}
              max={max}
              step='0.01'
              value={draft.compensation}
              disabled={disabled}
              aria-invalid={check.compensationError}
              aria-describedby='compensation-help'
              className='w-32 tabular-nums'
              onChange={(event) =>
                onChange({ ...draft, compensation: event.target.value })
              }
            />
            {[
              { label: 'Ninguna', value: 0 },
              { label: 'Mitad', value: Math.round(max * 50) / 100 },
              { label: 'Máxima', value: max },
            ].map((option) => (
              <Button
                key={option.label}
                size='sm'
                variant='outline'
                disabled={disabled}
                aria-pressed={Number(draft.compensation) === option.value}
                onClick={() =>
                  onChange({ ...draft, compensation: String(option.value) })
                }
              >
                {option.label}
              </Button>
            ))}
          </div>
          <p
            id='compensation-help'
            className={cn(
              'text-xs text-muted-foreground',
              check.compensationError && 'text-danger-ink'
            )}
          >
            {check.compensationError
              ? `Ingresá un monto entre 0 y ${formatMoney(max, row.currency)}.`
              : `El protocolo permite hasta ${formatMoney(max, row.currency)}. Se descuenta del valor protegido.`}
          </p>
        </div>
      ) : (
        <p className='text-xs text-muted-foreground'>
          {action.protocol_applied
            ? 'Este protocolo no permite compensación.'
            : 'Sin compensación: el análisis es anterior a los protocolos.'}
        </p>
      )}
    </Section>
  )
}

/** Dos líneas fijas: lo que hay que tener a la vista mientras se escribe. */
function OrderStrip({ row, action }: { row: TriageRow; action: AgentAction }) {
  return (
    <div className='rounded-md bg-muted px-3 py-1.5 text-xs leading-relaxed'>
      <p className='flex justify-between gap-3'>
        <span className='truncate'>
          <span className='font-semibold'>{row.order_code}</span> ·{' '}
          {action.protocol_applied
            ? formatProtocol(action.protocol_applied)
            : 'Sin protocolo'}
        </span>
        <span className='shrink-0 font-semibold tabular-nums'>
          {formatMoney(row.amount, row.currency)} {row.currency}
        </span>
      </p>
      {/* La zona viene dentro del nombre del comercio; no hay columna propia. */}
      <p className='truncate text-muted-foreground'>
        {row.merchant_name} · {row.city}
      </p>
    </div>
  )
}

function SentMessage({ row }: { row: TriageRow }) {
  return (
    <Section title='Mensaje enviado'>
      <p className='max-w-[65ch] rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap'>
        {row.sent_message}
      </p>
      <dl className='grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm'>
        <Field label='Enviado' value={formatDateTime(row.sent_at)} />
        <Field
          label='Borrador'
          value={
            row.draft_edited === null
              ? '—'
              : row.draft_edited
                ? 'Editado antes de enviar'
                : 'Aprobado sin edición'
          }
        />
        <Field
          label='Compensación'
          value={formatMoney(row.compensation_cost, row.currency)}
        />
        <Field label='Verificado' value={formatDateTime(row.verified_at)} />
      </dl>
    </Section>
  )
}

function Analysis({ action, row }: { action: AgentAction; row: TriageRow }) {
  return (
    <div className='flex flex-col gap-4 text-sm'>
      <AnalysisTags action={action} />
      <div className='space-y-1'>
        <h4 className='font-medium text-muted-foreground'>
          Acción recomendada
        </h4>
        <p className='max-w-[65ch] leading-relaxed font-medium'>
          {action.recommended_action}
        </p>
      </div>
      <div className='space-y-1'>
        <h4 className='font-medium text-muted-foreground'>Motivo</h4>
        <p className='max-w-[65ch] leading-relaxed'>{action.reason}</p>
      </div>
      <dl className='grid grid-cols-2 gap-x-4 gap-y-3.5'>
        <Field label='Categoría' value={formatCategory(action.category)} />
        <Field
          label='Valor en juego'
          value={formatMoney(action.protected_value, row.currency)}
        />
        <Field
          label='Modelo'
          value={`${action.model} · ${action.prompt_version}`}
        />
        <Field label='Analizada' value={formatDateTime(action.created_at)} />
      </dl>
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className='flex flex-col gap-2.5'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      {children}
    </section>
  )
}

function Field({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className='flex flex-col gap-0.5'>
      <dt className='text-xs text-muted-foreground'>{label}</dt>
      <dd className={cn('font-medium break-words tabular-nums', className)}>
        {value || '—'}
      </dd>
    </div>
  )
}

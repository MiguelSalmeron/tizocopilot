import { type BadgeVariant } from '@/components/ui/badge'
import {
  PROTOCOL_LABELS,
  STATUS_LABELS,
  STATUS_VARIANT,
  VIEW_LANES,
} from './constants'
import {
  type AgentAction,
  type AnalysisSource,
  type Country,
  type Currency,
  type IncidentContext,
  type Lane,
  type Priority,
  type ReplyDraft,
  type RoiVerifiedSummary,
  type TriageFilters,
  type TriageRow,
} from './types'

const CURRENCY_LOCALE: Record<Currency, string> = {
  NIO: 'es-NI',
  GTQ: 'es-GT',
}

export function formatMoney(
  value: number | null | undefined,
  currency: Currency
) {
  const amount = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(value: number | null | undefined) {
  const amount = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat('es-NI').format(amount)
}

// La base guarda los valores sin tildes; se corrigen solo al mostrarlos.
const ACCENTED: Record<string, string> = {
  direccion: 'Dirección',
  danado: 'Dañado',
  producto_danado: 'Producto dañado',
}

export function formatCategory(category: string) {
  if (!category) return 'Sin categoría'
  if (ACCENTED[category]) return ACCENTED[category]
  const text = category.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('es-NI', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

/** 95 → "1 h 35 min". Cero significa que todavía está dentro de lo prometido. */
export function formatDelay(minutes: number) {
  const total = Math.round(Number(minutes) || 0)
  if (total <= 0) return 'Sin retraso'
  if (total < 60) return `${total} min`
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

export function latestActionByIncident(actions: AgentAction[]) {
  const latest = new Map<string, AgentAction>()

  for (const action of actions) {
    const current = latest.get(action.incident_id)
    if (
      !current ||
      new Date(action.created_at).getTime() >
        new Date(current.created_at).getTime()
    ) {
      latest.set(action.incident_id, action)
    }
  }

  return latest
}

export function buildTriageRows(
  incidents: IncidentContext[],
  actions: AgentAction[]
): TriageRow[] {
  const latest = latestActionByIncident(actions)
  return incidents.map((incident) => ({
    ...incident,
    action: latest.get(incident.incident_id) ?? null,
  }))
}

/**
 * Una incidencia reabierta siempre escala, aunque el análisis dijera lo
 * contrario. Sin análisis todavía no se sabe a qué carril pertenece.
 */
export function laneOf(row: TriageRow): Lane {
  switch (row.incident_status) {
    case 'reabierta':
      return 'escalacion'
    case 'nueva':
    case 'en_proceso':
      if (!row.action) return 'sin_analizar'
      return row.action.needs_human ? 'escalacion' : 'rapido'
    case 'atendida_en_verificacion':
      return 'verificacion'
    default:
      return 'cerrada'
  }
}

export const isPending = (row: TriageRow) =>
  VIEW_LANES.pendientes.includes(laneOf(row))

/**
 * Ya se le escribió al cliente y falta su respuesta. `en_espera` solo no
 * alcanza: es el valor inicial de las incidencias que nadie atendió todavía.
 */
export const isAwaitingReply = (row: IncidentContext) =>
  row.incident_status === 'atendida_en_verificacion' ||
  (row.incident_status !== 'resuelta' &&
    row.verification_status === 'en_espera' &&
    Boolean(row.sent_at))

/** Minutos desde el envío, o desde la mejor fecha disponible. Nunca NaN. */
export function minutesWaiting(row: IncidentContext, now: number) {
  for (const value of [row.sent_at, row.updated_at, row.incident_created_at]) {
    const start = value ? new Date(value).getTime() : NaN
    if (Number.isFinite(start)) {
      return Math.max(0, Math.floor((now - start) / 60_000))
    }
  }
  return null
}

/** 18 → "Hace 18 min"; 125 → "Hace 2 h 5 min"; 3000 → "Hace 2 d". */
export function formatElapsed(minutes: number) {
  if (minutes < 1) return 'Recién'
  if (minutes < 24 * 60) return `Hace ${formatDelay(minutes)}`
  return `Hace ${Math.floor(minutes / (24 * 60))} d`
}

export function followUpMessage(row: IncidentContext) {
  const name = row.customer_name?.trim()
  return `Hola${name ? ` ${name}` : ''}, te escribimos de nuevo por tu orden ${row.order_code}. ¿Pudiste ver nuestro mensaje anterior? Contanos si ya quedó resuelto o si necesitás algo más.`
}

/** Incidencias sin cerrar que comparten orden con otra también sin cerrar. */
export function findSharedOrders(rows: TriageRow[]) {
  const byOrder = new Map<string, string[]>()
  for (const row of rows) {
    if (!row.order_id || laneOf(row) === 'cerrada') continue
    byOrder.set(row.order_id, [
      ...(byOrder.get(row.order_id) ?? []),
      row.incident_id,
    ])
  }
  return new Set([...byOrder.values()].filter((ids) => ids.length > 1).flat())
}

export function statusOf(row: IncidentContext): {
  label: string
  variant: BadgeVariant
} {
  if (row.incident_status === 'resuelta') {
    if (row.verification_status === 'verificada_rescatada') {
      return { label: 'Rescatada', variant: 'success' }
    }
    if (row.verification_status === 'perdida_cancelada') {
      return { label: 'Perdida', variant: 'danger' }
    }
  }
  return {
    label:
      STATUS_LABELS[row.incident_status] ?? formatCategory(row.incident_status),
    variant: STATUS_VARIANT[row.incident_status] ?? 'neutral',
  }
}

export function formatProtocol(protocol: string) {
  return (
    (PROTOCOL_LABELS as Record<string, string>)[protocol] ??
    formatCategory(protocol)
  )
}

export function formatSource(source: AnalysisSource) {
  return source === 'gemini' ? 'Gemini' : 'Reglas de respaldo'
}

export function initialDraft(action: AgentAction | null): ReplyDraft {
  return { message: action?.draft_reply ?? '', compensation: '0' }
}

/** El modelo a veces deja huecos como "[Nombre Cliente]" sin completar. */
const PLACEHOLDER = /\[[^\]\n]{2,40}\]/

export const findPlaceholder = (message: string) =>
  message.match(PLACEHOLDER)?.[0] ?? null

export type DraftCheck = {
  compensation: number
  placeholder: string | null
  compensationError: boolean
  ready: boolean
}

export function checkDraft(draft: ReplyDraft, action: AgentAction): DraftCheck {
  const max = Number(action.max_compensation_allowed) || 0
  const typed = Number(draft.compensation)
  const compensationError =
    max > 0 && !(Number.isFinite(typed) && typed >= 0 && typed <= max)
  const placeholder = findPlaceholder(draft.message)
  return {
    compensation:
      max > 0 && !compensationError ? Math.round(typed * 100) / 100 : 0,
    placeholder,
    compensationError,
    ready: Boolean(draft.message.trim()) && !placeholder && !compensationError,
  }
}

/** Nicaragua (+505) o Guatemala (+502) y 8 dígitos. Devuelve solo dígitos. */
export function parsePhone(value: string) {
  if (!/^\s*\+?[\d\s()-]+$/.test(value)) return null
  const digits = value.replace(/\D/g, '')
  return /^50[25]\d{8}$/.test(digits) ? digits : null
}

/** 50588887777 → "+505 8888 7777". Lo que no reconoce lo deja como vino. */
export function formatPhone(value: string | null | undefined) {
  const digits = parsePhone(value ?? '')
  return digits
    ? `+${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`
    : (value ?? '')
}

/** Lo que escribió el operador o, si no tocó el campo, el número guardado. */
export const phoneOf = (row: IncidentContext, phones: Record<string, string>) =>
  phones[row.incident_id] ?? formatPhone(row.customer_phone)

/** Sin número, el operador elige el contacto dentro de WhatsApp. */
export const whatsappLink = (message: string, digits = '') =>
  `https://wa.me/${digits}?text=${encodeURIComponent(message)}`

/** El espacio en `url` es a propósito: vacío, Telegram descarta el mensaje. */
export const telegramLink = (message: string) =>
  `https://t.me/share/url?url=%20&text=${encodeURIComponent(message)}`

export const mailtoLink = (subject: string, message: string) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`

/** País y prioridad, sin la pestaña: sirve para contar cada una. */
export function filterByAttributes(rows: TriageRow[], filters: TriageFilters) {
  return rows.filter(
    (row) =>
      (filters.country === 'all' || row.country === filters.country) &&
      (filters.priority === 'all' || row.action?.priority === filters.priority)
  )
}

export function filterByView(rows: TriageRow[], view: TriageFilters['view']) {
  return rows.filter((row) => VIEW_LANES[view].includes(laneOf(row)))
}

const time = (value: string) => new Date(value).getTime() || 0

/** Lo último en llegar va arriba; a igual hora, lo más urgente. */
export function sortQueue(rows: TriageRow[]) {
  return [...rows].sort(
    (a, b) =>
      time(b.incident_created_at) - time(a.incident_created_at) ||
      (b.action?.priority_score ?? 0) - (a.action?.priority_score ?? 0)
  )
}

export type CountryMoney = Record<Currency, number>

export type RoiTotals = {
  verifying: CountryMoney
  safe: CountryMoney
  lost: CountryMoney
  minutesSaved: number
}

/** Un monto por moneda; entre sí no se suman nunca. */
export function computeRoiTotals(roi: RoiVerifiedSummary[]): RoiTotals {
  const pick = (
    key:
      | 'valor_en_verificacion'
      | 'valor_protegido_neto_confirmado'
      | 'valor_perdido'
  ): CountryMoney => ({
    NIO: Number(roi.find((item) => item.currency === 'NIO')?.[key]) || 0,
    GTQ: Number(roi.find((item) => item.currency === 'GTQ')?.[key]) || 0,
  })

  return {
    verifying: pick('valor_en_verificacion'),
    safe: pick('valor_protegido_neto_confirmado'),
    lost: pick('valor_perdido'),
    minutesSaved: roi.reduce(
      (sum, item) => sum + (Number(item.minutos_ahorrados_sql) || 0),
      0
    ),
  }
}

type PendingCount = { pending: number; urgent: number }

export type ShiftSummary = PendingCount & {
  byLane: Record<Lane, number>
  byCountry: Record<Country, PendingCount>
}

/** Foto del turno: qué sigue abierto, qué urge y en qué país. */
export function computeShift(rows: TriageRow[]): ShiftSummary {
  const summary: ShiftSummary = {
    pending: 0,
    urgent: 0,
    byLane: {
      rapido: 0,
      escalacion: 0,
      sin_analizar: 0,
      verificacion: 0,
      cerrada: 0,
    },
    byCountry: {
      NI: { pending: 0, urgent: 0 },
      GT: { pending: 0, urgent: 0 },
    },
  }

  for (const row of rows) {
    summary.byLane[laneOf(row)] += 1
    if (!isPending(row)) continue

    const country = summary.byCountry[row.country]
    summary.pending += 1
    country.pending += 1

    if (row.action?.priority === 'alta') {
      summary.urgent += 1
      country.urgent += 1
    }
  }

  return summary
}

export function countByPriority(actions: AgentAction[]) {
  const counts: Record<Priority, number> = { alta: 0, media: 0, baja: 0 }
  for (const action of actions) {
    if (action.priority in counts) counts[action.priority] += 1
  }
  return counts
}

import { type Country, type TriageRow } from '@/features/triage/types'
import { formatDelay, isPending } from '@/features/triage/utils'

export type ProfileAxis = {
  axis: string
  /** Valor normalizado de 0 a 100, el que dibuja el radar. */
  score: Record<Country, number>
  /** Valor real ya formateado, el que se lee en la tabla. */
  detail: Record<Country, string>
}

const NO_DATA = 'Sin datos'

function measure(rows: TriageRow[]) {
  const open = rows.filter(isPending)
  const actions = rows.flatMap((row) => (row.action ? [row.action] : []))
  const average = (values: number[]) =>
    values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : null

  return {
    volume: rows.length,
    // Solo por atender: en las demás el reloj del retraso sigue corriendo.
    delay: average(
      open.map((row) => Math.max(0, Number(row.delay_minutes_calc) || 0))
    ),
    priority: average(
      actions.map((action) => Number(action.priority_score) || 0)
    ),
    escalation: average(
      actions.map((action) => (action.needs_human ? 100 : 0))
    ),
    resolution: rows.length
      ? ((rows.length - open.length) / rows.length) * 100
      : null,
  }
}

const clamp = (value: number) => Math.round(Math.min(100, Math.max(0, value)))

/** Compara contra el país con el valor más alto, que marca 100. */
const relative = (value: number | null, other: number | null) => {
  const top = Math.max(value ?? 0, other ?? 0)
  return top > 0 ? clamp(((value ?? 0) / top) * 100) : 0
}

const percent = (value: number | null) =>
  value === null ? NO_DATA : `${Math.round(value)} %`

export function buildCountryProfile(rows: TriageRow[]): ProfileAxis[] {
  const NI = measure(rows.filter((row) => row.country === 'NI'))
  const GT = measure(rows.filter((row) => row.country === 'GT'))

  return [
    {
      axis: 'Volumen',
      score: {
        NI: relative(NI.volume, GT.volume),
        GT: relative(GT.volume, NI.volume),
      },
      detail: {
        NI: `${NI.volume} incid.`,
        GT: `${GT.volume} incid.`,
      },
    },
    {
      axis: 'Prioridad',
      score: { NI: clamp(NI.priority ?? 0), GT: clamp(GT.priority ?? 0) },
      detail: {
        NI: NI.priority === null ? NO_DATA : `${Math.round(NI.priority)} / 100`,
        GT: GT.priority === null ? NO_DATA : `${Math.round(GT.priority)} / 100`,
      },
    },
    {
      axis: 'Retraso',
      score: {
        NI: relative(NI.delay, GT.delay),
        GT: relative(GT.delay, NI.delay),
      },
      detail: {
        NI: NI.delay === null ? NO_DATA : formatDelay(NI.delay),
        GT: GT.delay === null ? NO_DATA : formatDelay(GT.delay),
      },
    },
    {
      axis: 'Escalación',
      score: { NI: clamp(NI.escalation ?? 0), GT: clamp(GT.escalation ?? 0) },
      detail: { NI: percent(NI.escalation), GT: percent(GT.escalation) },
    },
    {
      axis: 'Atendidas',
      score: { NI: clamp(NI.resolution ?? 0), GT: clamp(GT.resolution ?? 0) },
      detail: { NI: percent(NI.resolution), GT: percent(GT.resolution) },
    },
  ]
}

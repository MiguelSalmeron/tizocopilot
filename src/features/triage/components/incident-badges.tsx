import { TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { PRIORITY_LABELS, PRIORITY_VARIANT } from '../constants'
import { type AgentAction, type IncidentContext } from '../types'
import { formatNumber, formatProtocol, formatSource, statusOf } from '../utils'

export function StatusBadge({
  row,
  celebrate = false,
}: {
  row: IncidentContext
  celebrate?: boolean
}) {
  const { label, variant } = statusOf(row)
  return (
    <Badge
      variant={variant}
      dot
      className={celebrate ? 'animate-sello' : undefined}
    >
      {label}
    </Badge>
  )
}

export function PriorityBadge({ action }: { action: AgentAction }) {
  return (
    <Badge variant={PRIORITY_VARIANT[action.priority]} dot>
      {PRIORITY_LABELS[action.priority]} · {action.priority_score}
    </Badge>
  )
}

export function SharedOrderNotice() {
  return (
    <p className='flex items-center gap-1.5 text-xs font-medium text-warning-ink'>
      <TriangleAlert aria-hidden='true' className='size-3.5 shrink-0' />
      Esta orden ya tiene otra incidencia activa
    </p>
  )
}

const TAG_CLASS =
  'inline-flex h-5.5 items-center rounded-md border px-2 text-xs whitespace-nowrap text-muted-foreground tabular-nums'

/**
 * Cómo se produjo el análisis. Los anteriores al backend v2 no guardaron
 * protocolo ni latencia: esas etiquetas se omiten en lugar de inventarlas.
 */
export function AnalysisTags({
  action,
  className,
}: {
  action: AgentAction
  className?: string
}) {
  return (
    <ul
      aria-label='Origen del análisis'
      className={cn('flex flex-wrap gap-1.5', className)}
    >
      {action.protocol_applied ? (
        <li className={TAG_CLASS}>{formatProtocol(action.protocol_applied)}</li>
      ) : null}
      {action.analysis_source ? (
        <li className={TAG_CLASS}>{formatSource(action.analysis_source)}</li>
      ) : null}
      {action.latency_ms === null ? null : (
        <li className={TAG_CLASS}>{formatNumber(action.latency_ms)} ms</li>
      )}
    </ul>
  )
}

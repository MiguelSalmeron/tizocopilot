import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ORDER_OUTCOMES } from '../constants'
import { type OrderOutcome, type TriageRow } from '../types'

type OrderEventControlProps = {
  row: TriageRow
  busy: boolean
  onOutcome: (row: TriageRow, outcome: OrderOutcome) => void
  className?: string
}

/** Control de demo: hace las veces del sistema que informa el fin de la orden. */
export function OrderEventControl({
  row,
  busy,
  onOutcome,
  className,
}: OrderEventControlProps) {
  return (
    <div
      role='group'
      aria-label={`Simular evento de orden de ${row.order_code}`}
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed px-3 py-2',
        className
      )}
    >
      <span className='me-auto text-xs text-muted-foreground'>
        {busy ? 'Registrando evento…' : 'Simular evento de orden'}
      </span>
      <span className='flex gap-1.5'>
        {ORDER_OUTCOMES.map(({ value, label }) => (
          <Button
            key={value}
            size='sm'
            variant='outline'
            className='h-7 px-2.5 text-xs'
            disabled={busy}
            onClick={() => onOutcome(row, value)}
          >
            {label}
          </Button>
        ))}
      </span>
    </div>
  )
}

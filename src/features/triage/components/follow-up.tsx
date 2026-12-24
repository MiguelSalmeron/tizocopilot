import { useEffect, useState } from 'react'
import { Clock, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { type IncidentContext } from '../types'
import {
  followUpMessage,
  formatElapsed,
  minutesWaiting,
  parsePhone,
  whatsappLink,
} from '../utils'
import { ChannelLink } from './contact-channels'

/** Pasado este tiempo sin respuesta, conviene insistir. */
const SLOW_REPLY_MINUTES = 15

/** Cuánto lleva el cliente sin responder y un segundo mensaje a mano. */
export function FollowUp({
  row,
  phone,
  className,
}: {
  row: IncidentContext
  phone: string
  className?: string
}) {
  const minutes = minutesWaiting(row, useNow())
  const digits = parsePhone(phone)

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <Badge
        variant={
          minutes !== null && minutes > SLOW_REPLY_MINUTES
            ? 'warning'
            : 'neutral'
        }
      >
        <Clock aria-hidden='true' />
        {minutes === null ? '' : `${formatElapsed(minutes)} · `}Sin respuesta
      </Badge>
      <ChannelLink
        href={digits ? whatsappLink(followUpMessage(row), digits) : null}
        variant='outline'
        size='sm'
        label={`2do toque por WhatsApp de ${row.order_code}`}
      >
        <MessageCircle />
        2do toque por WhatsApp
      </ChannelLink>
      {digits ? null : (
        <span className='text-xs text-danger-ink'>
          Falta un teléfono válido en el detalle.
        </span>
      )}
    </div>
  )
}

/** Hora actual que se renueva sola, para que el contador avance sin recargar. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

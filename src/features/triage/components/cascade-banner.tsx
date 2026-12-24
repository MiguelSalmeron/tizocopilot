import { useId, useState } from 'react'
import { ChevronDown, Copy, MessageCircle, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { type AgentAction, type CascadeAlert, type TriageRow } from '../types'
import { formatDateTime, formatMoney, whatsappLink } from '../utils'
import { CountryMark } from './country-mark'

type CascadeBannerProps = {
  alerts: CascadeAlert[]
  /** Del más reciente al más antiguo, como llegan de la base. */
  actions: AgentAction[]
  rows: TriageRow[]
  onOpenIncident: (id: string) => void
}

export function CascadeBanner({ alerts, ...props }: CascadeBannerProps) {
  if (!alerts.length) return null

  return (
    <section
      aria-label='Alertas de cascada'
      className='animate-entrada divide-y divide-danger/20 overflow-hidden rounded-xl border border-danger/30 bg-danger-soft'
    >
      {alerts.map((alert) => (
        <CascadeItem
          key={`${alert.cluster_id}-${alert.country}`}
          alert={alert}
          {...props}
        />
      ))}
    </section>
  )
}

function CascadeItem({
  alert,
  actions,
  rows,
  onOpenIncident,
}: Omit<CascadeBannerProps, 'alerts'> & { alert: CascadeAlert }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  // La vista no trae el mensaje: está en el análisis que detectó la cascada.
  const message = actions.find(
    (action) =>
      action.merchant_message &&
      (action.cluster_id === alert.cluster_id ||
        alert.incident_ids.includes(action.incident_id))
  )?.merchant_message
  const affected = rows.filter((row) =>
    alert.incident_ids.includes(row.incident_id)
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message ?? '')
      toast.success('Mensaje al comercio copiado')
    } catch {
      toast.error('No se pudo copiar el mensaje')
    }
  }

  return (
    <div>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className='flex w-full items-center gap-3 px-4 py-3.5 text-start outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @2xl/content:px-5'
      >
        <TriangleAlert
          aria-hidden='true'
          className='size-5 shrink-0 text-danger-ink'
        />
        <span className='min-w-0 flex-1'>
          <span className='block font-display text-sm font-semibold text-danger-ink'>
            Cascada en {alert.merchant_name}
          </span>
          <span className='block text-sm'>
            {alert.open_count} incidencias abiertas ·{' '}
            {formatMoney(alert.total_amount_at_risk, alert.currency)} en riesgo
          </span>
        </span>
        <span className='hidden text-sm font-medium text-danger-ink @2xl/content:block'>
          {open ? 'Ocultar detalle' : 'Ver detalle y mensaje'}
        </span>
        <ChevronDown
          aria-hidden='true'
          className={cn(
            'size-4 shrink-0 text-danger-ink transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className='px-4 pb-4 @2xl/content:ps-13 @2xl/content:pe-5'
      >
        <div className='grid gap-x-8 gap-y-5 @3xl/content:grid-cols-[1fr_1.4fr]'>
          <div className='space-y-3 text-sm'>
            <p className='flex items-center gap-2.5'>
              <CountryMark country={alert.country} />
              {alert.city} · Última incidencia:{' '}
              {formatDateTime(alert.latest_incident_at)}
            </p>
            <div>
              <h3 className='mb-1.5 text-sm font-semibold'>
                Órdenes afectadas
              </h3>
              <ul className='space-y-1'>
                {affected.map((row) => (
                  <li
                    key={row.incident_id}
                    className='flex items-baseline justify-between gap-3'
                  >
                    <button
                      type='button'
                      aria-haspopup='dialog'
                      className='rounded-sm font-medium underline decoration-danger/40 underline-offset-4 outline-hidden hover:decoration-danger-ink focus-visible:ring-2 focus-visible:ring-ring'
                      onClick={() => onOpenIncident(row.incident_id)}
                    >
                      {row.order_code}
                    </button>
                    <span className='tabular-nums'>
                      {formatMoney(row.amount, row.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className='text-sm'>
            <h3 className='mb-1.5 font-semibold'>
              Mensaje sugerido al comercio
            </h3>
            {message ? (
              <>
                <p className='max-w-[65ch] leading-relaxed whitespace-pre-wrap'>
                  {message}
                </p>
                <div className='mt-3 flex flex-wrap gap-2'>
                  <Button size='sm' variant='outline' onClick={handleCopy}>
                    <Copy />
                    Copiar mensaje
                  </Button>
                  <Button size='sm' variant='outline' asChild>
                    <a
                      href={whatsappLink(message)}
                      target='_blank'
                      rel='noopener noreferrer'
                    >
                      <MessageCircle />
                      Abrir en WhatsApp
                    </a>
                  </Button>
                </div>
              </>
            ) : (
              <p className='max-w-[65ch] leading-relaxed'>
                El copiloto todavía no redactó este mensaje. Abrí una de las
                órdenes y pulsá Reanalizar.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

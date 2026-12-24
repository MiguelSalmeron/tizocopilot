import {
  Bot,
  Database,
  PackageCheck,
  Send,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { PROTOCOL_LABELS } from '@/features/triage/constants'
import { type Protocol } from '@/features/triage/types'

const FLOW_STEPS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Database,
    title: 'Entra la incidencia',
    description:
      'Supabase calcula el retraso y cuenta cuántas incidencias recientes tiene el mismo comercio.',
  },
  {
    icon: Workflow,
    title: 'n8n la analiza',
    description:
      'Gemini 2.5 Flash aplica un protocolo, asigna prioridad y redacta la respuesta.',
  },
  {
    icon: Send,
    title: 'Una persona aprueba',
    description:
      'Con un clic en Carril rápido o con confirmación en Escalación. El envío es simulado.',
  },
  {
    icon: PackageCheck,
    title: 'La orden lo confirma',
    description:
      'El valor se cuenta como protegido solo cuando la orden termina entregada.',
  },
]

const PROTOCOLS: {
  protocol: Protocol
  when: string
  response: string
  compensation: string
}[] = [
  {
    protocol: 'retraso_simple',
    when: 'Demora corta y la orden ya va en camino.',
    response: 'Avisa y se disculpa. Puede ir por Carril rápido.',
    compensation: 'No permite',
  },
  {
    protocol: 'pago_monto_alto',
    when: 'Problema de cobro, orden de monto alto o caso reabierto.',
    response: 'Escala para que alguien revise antes de prometer algo.',
    compensation: 'No permite',
  },
  {
    protocol: 'rescate_critico',
    when: 'Retraso largo y un cliente a punto de cancelar.',
    response: 'Escala con prioridad alta para salvar la orden.',
    compensation: 'Hasta el 15 % del monto',
  },
  {
    protocol: 'incidente_cascada',
    when: 'Varias incidencias del mismo comercio en 30 minutos.',
    response: 'Escala, avisa en la bandeja y redacta un mensaje al comercio.',
    compensation: 'No permite',
  },
]

const OUTCOMES: {
  label: string
  variant: BadgeVariant
  description: string
}[] = [
  {
    label: 'Entregada',
    variant: 'success',
    description:
      'El caso se cierra como rescatado y suma su monto menos la compensación.',
  },
  {
    label: 'Cancelada',
    variant: 'danger',
    description: 'El caso se cierra y su monto pasa a valor perdido.',
  },
  {
    label: 'Reabierta',
    variant: 'warning',
    description: 'El caso vuelve a Escalación para que alguien lo retome.',
  },
]

export function ArchitecturePage() {
  return (
    <Main>
      <PageHeader
        title='Cómo funciona'
        description='Qué hace el copiloto con cada incidencia, quién decide y cuándo un rescate cuenta como tal.'
      />

      <div className='flex flex-col gap-4'>
        <Card>
          <CardHeader className='px-5'>
            <CardTitle>Recorrido de una incidencia</CardTitle>
          </CardHeader>
          <CardContent className='px-5'>
            <ol className='grid gap-x-6 gap-y-6 @2xl/content:grid-cols-2 @5xl/content:grid-cols-4'>
              {FLOW_STEPS.map((step, index) => (
                <li key={step.title} className='flex flex-col gap-3'>
                  <div className='flex items-center gap-3'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-ink'>
                      <step.icon aria-hidden='true' className='size-4.5' />
                    </span>
                    {index < FLOW_STEPS.length - 1 ? (
                      <span
                        aria-hidden='true'
                        className='hidden h-px flex-1 bg-border @5xl/content:block'
                      />
                    ) : null}
                  </div>
                  <div className='space-y-1'>
                    <h3 className='text-sm font-semibold'>
                      {index + 1}. {step.title}
                    </h3>
                    <p className='max-w-[46ch] text-sm leading-relaxed text-muted-foreground'>
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className='px-5'>
            <CardTitle>Cuatro protocolos operativos</CardTitle>
            <CardDescription>
              Cada análisis aplica uno, y queda visible en la incidencia.
            </CardDescription>
          </CardHeader>
          <CardContent className='px-5'>
            <div
              aria-hidden='true'
              className='hidden grid-cols-[1.1fr_1.6fr_1.8fr_1.1fr] gap-x-6 pb-2 text-xs font-medium text-muted-foreground @3xl/content:grid'
            >
              <span>Protocolo</span>
              <span>Cuándo aplica</span>
              <span>Qué hace</span>
              <span>Compensación</span>
            </div>
            <ul>
              {PROTOCOLS.map((item) => (
                <li
                  key={item.protocol}
                  className='grid gap-x-6 gap-y-1 border-t py-3 text-sm leading-relaxed @3xl/content:grid-cols-[1.1fr_1.6fr_1.8fr_1.1fr]'
                >
                  <h3 className='font-semibold'>
                    {PROTOCOL_LABELS[item.protocol]}
                  </h3>
                  <p>{item.when}</p>
                  <p>{item.response}</p>
                  <p className='text-muted-foreground'>
                    <span className='@3xl/content:sr-only'>Compensación: </span>
                    {item.compensation}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className='grid gap-4 @3xl/content:grid-cols-2'>
          <Card>
            <CardHeader className='px-5'>
              <CardTitle>Verificación en dos estados</CardTitle>
              <CardDescription>
                Responder no es rescatar: son dos momentos distintos.
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-4 px-5 text-sm leading-relaxed'>
              <p>
                <span className='font-semibold'>1. En verificación.</span> El
                mensaje salió y el monto todavía no cuenta como protegido.
              </p>
              <div>
                <p className='mb-2.5'>
                  <span className='font-semibold'>2. Resultado final.</span> Lo
                  define lo que pasa con la orden:
                </p>
                <ul className='space-y-2.5'>
                  {OUTCOMES.map((outcome) => (
                    <li key={outcome.label} className='flex items-start gap-3'>
                      <Badge
                        variant={outcome.variant}
                        dot
                        className='w-24 justify-center'
                      >
                        {outcome.label}
                      </Badge>
                      <span>{outcome.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='px-5'>
              <CardTitle className='flex items-center gap-2'>
                <Bot aria-hidden='true' className='size-4.5 text-primary-ink' />
                Si la IA no responde
              </CardTitle>
              <CardDescription>
                El turno sigue con reglas fijas, sin esperar a Gemini.
              </CardDescription>
            </CardHeader>
            <CardContent className='px-5'>
              <ul className='list-disc space-y-2 ps-4 text-sm leading-relaxed marker:text-primary-ink'>
                <li>
                  n8n aplica reglas determinísticas: los mismos datos dan
                  siempre el mismo resultado.
                </li>
                <li>
                  El caso va a Escalación, aunque sea un retraso simple, para
                  que una persona valide la respuesta.
                </li>
                <li>
                  La incidencia lleva la etiqueta “Reglas de respaldo” e Impacto
                  y ROI cuenta cada ejecución.
                </li>
                <li>
                  Podés verlo con “Simular fallo de IA” en la Bandeja de Triage.
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className='px-5'>
            <CardTitle>Quién calcula y quién escribe</CardTitle>
          </CardHeader>
          <CardContent className='px-5'>
            <ul className='grid list-disc gap-x-10 gap-y-2 ps-4 text-sm leading-relaxed marker:text-primary-ink @3xl/content:grid-cols-2'>
              <li>
                SQL calcula retrasos, cascadas, tiempos reales, tasas y montos.
                La IA no toca esas cifras.
              </li>
              <li>
                La app solo lee de Supabase, con la llave pública y RLS activo.
              </li>
              <li>Todas las escrituras pasan por los webhooks de n8n.</li>
              <li>NIO y GTQ se mantienen separados en cada paso.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </Main>
  )
}

import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  LabelList,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  COUNTRIES,
  COUNTRY_LABELS,
  PRIORITY_LABELS,
} from '@/features/triage/constants'
import {
  type AgentAction,
  type Country,
  type IncidentContext,
  type Priority,
} from '@/features/triage/types'
import {
  buildTriageRows,
  countByPriority,
  formatCategory,
  latestActionByIncident,
} from '@/features/triage/utils'
import { buildCountryProfile, type ProfileAxis } from '../profile'

type ChartDatum = {
  name: string
  value: number
  fill: string
}

const PRIORITY_FILL: Record<Priority, string> = {
  alta: 'var(--danger)',
  media: 'var(--warning)',
  baja: 'var(--neutral)',
}

// Índigo relleno contra tinta punteada: se distinguen también sin color.
const COUNTRY_STROKE: Record<Country, string> = {
  NI: 'var(--primary-ink)',
  GT: 'var(--foreground)',
}

const REDUCED_MOTION = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches

type RoiChartsProps = {
  incidents: IncidentContext[]
  actions: AgentAction[]
}

export function RoiCharts({ incidents, actions }: RoiChartsProps) {
  const { categoryData, priorityData, total } = useMemo(() => {
    // Una incidencia analizada varias veces cuenta una sola vez, con su última
    // acción. Es el mismo criterio de roi_verified_summary y de las tarjetas.
    const latest = Array.from(latestActionByIncident(actions).values())

    const byCategory = new Map<string, number>()
    for (const action of latest) {
      const label = formatCategory(action.category)
      byCategory.set(label, (byCategory.get(label) ?? 0) + 1)
    }
    const counts = countByPriority(latest)

    return {
      total: latest.length,
      categoryData: Array.from(byCategory, ([name, value]) => ({
        name,
        value,
        fill: 'var(--primary)',
      })).sort((a, b) => b.value - a.value),
      priorityData: (['alta', 'media', 'baja'] as const).map((priority) => ({
        name: PRIORITY_LABELS[priority],
        value: counts[priority],
        fill: PRIORITY_FILL[priority],
      })),
    }
  }, [actions])

  const profile = useMemo(
    () => buildCountryProfile(buildTriageRows(incidents, actions)),
    [incidents, actions]
  )

  const totalLabel =
    total === 1 ? '1 incidencia analizada' : `${total} incidencias analizadas`

  return (
    <div className='grid gap-4 @4xl/content:grid-cols-2'>
      <CountryRadarCard profile={profile} />
      <div className='flex flex-col gap-4'>
        <BarCard
          title='Incidencias por categoría'
          description={`Qué tipo de problema detectó el copiloto en ${totalLabel}.`}
          data={categoryData}
        />
        <BarCard
          title='Incidencias por prioridad'
          description={`Qué tan urgentes resultaron, sobre ${totalLabel}.`}
          data={priorityData}
        />
      </div>
    </div>
  )
}

function CountryRadarCard({ profile }: { profile: ProfileAxis[] }) {
  return (
    <Card className='animate-entrada'>
      <CardHeader className='px-5'>
        <CardTitle>Nicaragua y Guatemala, lado a lado</CardTitle>
        <CardDescription>
          Cinco ejes de 0 a 100. Volumen y retraso se miden contra el país con
          el valor más alto.
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col justify-between gap-4 px-5'>
        {/* La tabla de abajo ya da los mismos datos en texto. */}
        <div aria-hidden='true' className='h-72 [&_svg]:overflow-visible'>
          <ResponsiveContainer
            width='100%'
            height='100%'
            initialDimension={{ width: 320, height: 288 }}
          >
            <RadarChart
              data={profile}
              outerRadius='66%'
              accessibilityLayer={false}
            >
              <PolarGrid stroke='var(--input)' />
              <PolarAngleAxis
                dataKey='axis'
                tick={{ fontSize: 12, fill: 'var(--foreground)' }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={false}
                axisLine={false}
              />
              {COUNTRIES.map(({ code }) => (
                <Radar
                  key={code}
                  name={COUNTRY_LABELS[code]}
                  dataKey={(item: ProfileAxis) => item.score[code]}
                  stroke={COUNTRY_STROKE[code]}
                  strokeWidth={2}
                  strokeDasharray={code === 'GT' ? '5 4' : undefined}
                  fill={COUNTRY_STROKE[code]}
                  fillOpacity={code === 'NI' ? 0.2 : 0.06}
                  dot={{ r: 3, fill: COUNTRY_STROKE[code], strokeWidth: 0 }}
                  isAnimationActive={!REDUCED_MOTION}
                  animationDuration={400}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <table className='w-full text-sm tabular-nums'>
          <caption className='sr-only'>
            Comparación entre Nicaragua y Guatemala por eje
          </caption>
          <thead>
            <tr className='text-xs text-muted-foreground'>
              <th scope='col' className='pb-2 text-start font-medium'>
                Eje
              </th>
              {COUNTRIES.map(({ code }) => (
                <th
                  key={code}
                  scope='col'
                  className='pb-2 text-end font-medium'
                >
                  <span className='inline-flex items-center gap-1.5'>
                    <svg aria-hidden='true' width='16' height='4'>
                      <line
                        x1='0'
                        x2='16'
                        y1='2'
                        y2='2'
                        stroke={COUNTRY_STROKE[code]}
                        strokeWidth='2'
                        strokeDasharray={code === 'GT' ? '4 2' : undefined}
                      />
                    </svg>
                    {COUNTRY_LABELS[code]}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {profile.map(({ axis, detail }) => (
              <tr key={axis} className='border-t'>
                <th scope='row' className='py-1.5 text-start font-normal'>
                  {axis}
                </th>
                {COUNTRIES.map(({ code }) => (
                  <td key={code} className='py-1.5 text-end font-medium'>
                    {detail[code]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className='text-xs text-muted-foreground'>
          Retraso promedia las incidencias por atender. Prioridad y escalación,
          solo las que ya analizó el copiloto. Atendidas cuenta las que tienen
          mensaje enviado o están cerradas.
        </p>
      </CardContent>
    </Card>
  )
}

type BarCardProps = {
  title: string
  description: string
  data: ChartDatum[]
}

function BarCard({ title, description, data }: BarCardProps) {
  const summary = data.map(({ name, value }) => `${name}: ${value}`).join(', ')
  const empty = data.every(({ value }) => value === 0)

  return (
    <Card className='flex-1 animate-entrada'>
      <CardHeader className='px-5'>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col justify-center px-5'>
        {empty ? (
          <p className='flex h-36 items-center justify-center text-sm text-muted-foreground'>
            Todavía no hay análisis del copiloto.
          </p>
        ) : (
          <div
            role='img'
            aria-label={`${title}. ${summary}`}
            style={{ height: Math.max(144, data.length * 44) }}
          >
            <ResponsiveContainer
              width='100%'
              height='100%'
              initialDimension={{ width: 320, height: 144 }}
            >
              <BarChart
                data={data}
                layout='vertical'
                accessibilityLayer={false}
                margin={{ top: 0, right: 36, bottom: 0, left: 0 }}
              >
                <XAxis type='number' hide domain={[0, 'dataMax']} />
                <YAxis
                  type='category'
                  dataKey='name'
                  width={88}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 13, fill: 'var(--foreground)' }}
                />
                <Bar
                  dataKey='value'
                  barSize={20}
                  minPointSize={1} // sin esto, un cero no dibuja su etiqueta
                  radius={[4, 4, 4, 4]}
                  background={{ fill: 'var(--muted)', radius: 4 }}
                  isAnimationActive={!REDUCED_MOTION}
                  animationDuration={400}
                >
                  <LabelList
                    dataKey='value'
                    position='right'
                    offset={10}
                    fontSize={13}
                    fontWeight={600}
                    fill='var(--foreground)'
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

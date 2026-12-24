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
  MANUAL_BASELINES,
} from '@/features/triage/constants'
import { type RoiVerifiedSummary } from '@/features/triage/types'
import { formatNumber } from '@/features/triage/utils'

export function BaselineCard({ roi }: { roi: RoiVerifiedSummary[] }) {
  const averages = COUNTRIES.map(({ code }) => ({
    code,
    minutes:
      roi.find((item) => item.country === code)?.avg_response_minutes_real ??
      null,
  }))

  return (
    <Card className='animate-entrada'>
      <CardHeader className='px-5'>
        <CardTitle>Tiempo real contra el proceso manual</CardTitle>
        <CardDescription className='max-w-[75ch]'>
          El tiempo real va desde que entra la incidencia hasta que se envía la
          respuesta. SQL lo promedia por país, con todas las categorías juntas.
        </CardDescription>
      </CardHeader>
      <CardContent className='overflow-x-auto px-5'>
        <table className='w-full text-sm tabular-nums'>
          <thead>
            <tr className='text-xs text-muted-foreground'>
              <th scope='col' className='pb-2 text-start font-medium'>
                Categoría
              </th>
              <th scope='col' className='ps-4 pb-2 text-end font-medium'>
                Manual
              </th>
              {averages.map(({ code, minutes }) => (
                <th
                  key={code}
                  scope='col'
                  className='ps-4 pb-2 text-end font-medium'
                >
                  {COUNTRY_LABELS[code]}
                  <span className='block font-normal'>
                    {minutes === null
                      ? 'sin envíos'
                      : `${formatNumber(minutes)} min reales`}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MANUAL_BASELINES.map((baseline) => (
              <tr key={baseline.label} className='border-t'>
                <th scope='row' className='py-2 text-start font-normal'>
                  {baseline.label}
                </th>
                <td className='py-2 ps-4 text-end font-medium whitespace-nowrap'>
                  {baseline.minutes} min
                </td>
                {averages.map(({ code, minutes }) => (
                  <td key={code} className='py-2 ps-4 text-end'>
                    <Difference manual={baseline.minutes} real={minutes} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

function Difference({ manual, real }: { manual: number; real: number | null }) {
  if (real === null) return <span className='text-muted-foreground'>—</span>

  const saved = Math.round((manual - real) * 10) / 10
  return saved >= 0 ? (
    <span className='font-medium text-success-ink'>
      {formatNumber(saved)} min menos
    </span>
  ) : (
    <span className='font-medium text-danger-ink'>
      {formatNumber(-saved)} min más
    </span>
  )
}

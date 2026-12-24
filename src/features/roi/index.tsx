import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { DataError } from '@/components/data-error'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import {
  useAgentActions,
  useIncidents,
  useRoiSummary,
} from '@/features/triage/api'
import { CurrencyBar } from '@/features/triage/components/currency-bar'
import { COUNTRIES } from '@/features/triage/constants'
import { computeRoiTotals } from '@/features/triage/utils'
import { BaselineCard } from './components/baseline-card'
import { RoiAssumptions } from './components/roi-assumptions'
import { RoiFunnelCard } from './components/roi-funnel-card'

// Recharts viaja aparte: las cifras se ven sin esperar a los gráficos.
const RoiCharts = lazy(() =>
  import('./components/roi-charts').then((module) => ({
    default: module.RoiCharts,
  }))
)

export function RoiPage() {
  const roiQuery = useRoiSummary()
  const actionsQuery = useAgentActions()
  const incidentsQuery = useIncidents()

  const queries = [roiQuery, actionsQuery, incidentsQuery]
  const error = queries.find((query) => query.error)?.error
  const isFetching = queries.some((query) => query.isFetching)
  const totals = roiQuery.data && computeRoiTotals(roiQuery.data)

  const handleRefresh = () => {
    for (const query of queries) void query.refetch()
  }

  return (
    <Main>
      <PageHeader
        title='Impacto y ROI'
        description='Qué valor está confirmado, cuál sigue en verificación y cuál se perdió en cada país.'
        onRefresh={handleRefresh}
        refreshing={isFetching}
      />

      {error ? (
        <DataError error={error} onRetry={handleRefresh} />
      ) : (
        <div className='flex flex-col gap-4'>
          <CurrencyBar safe={totals?.safe} verifying={totals?.verifying} />

          <div className='grid gap-4 @3xl/content:grid-cols-2'>
            {COUNTRIES.map(({ code, currency }) =>
              roiQuery.data ? (
                <RoiFunnelCard
                  key={code}
                  country={code}
                  currency={currency}
                  summary={roiQuery.data.find((item) => item.country === code)}
                />
              ) : (
                <Skeleton key={code} className='h-[27rem] rounded-xl' />
              )
            )}
          </div>

          {roiQuery.data ? (
            <BaselineCard roi={roiQuery.data} />
          ) : (
            <Skeleton className='h-56 rounded-xl' />
          )}

          {actionsQuery.data && incidentsQuery.data ? (
            <Suspense fallback={<ChartsSkeleton />}>
              <RoiCharts
                actions={actionsQuery.data}
                incidents={incidentsQuery.data}
              />
            </Suspense>
          ) : (
            <ChartsSkeleton />
          )}

          <RoiAssumptions />
        </div>
      )}
    </Main>
  )
}

function ChartsSkeleton() {
  return (
    <div className='grid gap-4 @4xl/content:grid-cols-2'>
      <Skeleton className='h-[36rem] rounded-xl' />
      <div className='flex flex-col gap-4'>
        <Skeleton className='min-h-60 flex-1 rounded-xl' />
        <Skeleton className='min-h-60 flex-1 rounded-xl' />
      </div>
    </div>
  )
}

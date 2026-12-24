import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { describeError } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DataError } from '@/components/data-error'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import {
  AlreadyProcessedError,
  useAgentActions,
  useCascadeAlerts,
  useDispatchMutation,
  useIncidents,
  useOrderOutcomeMutation,
  useReanalyzeMutation,
  useRefreshTriage,
  useRoiSummary,
  useSimulateMutation,
} from './api'
import { CascadeBanner } from './components/cascade-banner'
import { ExportMenu } from './components/export-menu'
import { LaneBoard, type BusyKind } from './components/lane-board'
import { SimulateMenu } from './components/simulate-menu'
import { TriageFilters, ViewSwitch } from './components/triage-filters'
import { TriageKpis, TriageKpisSkeleton } from './components/triage-kpis'
import { TriageSheet } from './components/triage-sheet'
import { LANE_LABELS } from './constants'
import {
  type AgentAction,
  type CascadeAlert,
  type Country,
  type IncidentContext,
  type OrderOutcome,
  type ReplyDraft,
  type RoiVerifiedSummary,
  type SimulationInput,
  type TriageFilters as Filters,
  type TriageRow,
  type TriageView,
} from './types'
import {
  buildTriageRows,
  checkDraft,
  filterByAttributes,
  filterByView,
  findSharedOrders,
  formatProtocol,
  formatSource,
  sortQueue,
} from './utils'

const INITIAL_FILTERS: Filters = {
  view: 'pendientes',
  country: 'all',
  priority: 'all',
}

// Referencias estables: un `[]` nuevo por render invalidaría los useMemo.
const NO_INCIDENTS: IncidentContext[] = []
const NO_ACTIONS: AgentAction[] = []
const NO_ALERTS: CascadeAlert[] = []
const NO_ROI: RoiVerifiedSummary[] = []

const ERROR_TITLES: Record<BusyKind, string> = {
  reanalyze: 'No se pudo analizar la incidencia',
  dispatch: 'No se pudo enviar la respuesta',
  outcome: 'No se pudo registrar el evento',
}

const OUTCOME_TOASTS: Record<OrderOutcome, string> = {
  entregada: 'entregada: el valor quedó protegido',
  cancelada: 'cancelada: el valor se cuenta como perdido',
  reabierta: 'reabierta: volvió a Escalación',
}

export function TriagePage() {
  const incidentsQuery = useIncidents()
  const actionsQuery = useAgentActions()
  const cascadesQuery = useCascadeAlerts()
  const roiQuery = useRoiSummary()
  const { mutateAsync: simulate, isPending: simulating } = useSimulateMutation()
  const { mutateAsync: reanalyze } = useReanalyzeMutation()
  const { mutateAsync: dispatch } = useDispatchMutation()
  const { mutateAsync: sendOutcome } = useOrderOutcomeMutation()
  const refresh = useRefreshTriage()

  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState<Record<string, BusyKind>>({})
  // `busy` recién deshabilita los botones al repintar; esto frena un segundo
  // clic que llegue antes, desde la tarjeta o desde el panel.
  const inFlight = useRef(new Set<string>())
  // Fuera del panel: cerrarlo no pierde lo escrito, y la tarjeta envía eso mismo.
  const [drafts, setDrafts] = useState<Record<string, ReplyDraft>>({})
  // Por incidencia y solo en memoria: el número editado nunca va a Supabase.
  const [phones, setPhones] = useState<Record<string, string>>({})
  const [arrivedIds, setArrivedIds] = useState<string[]>([])
  const [rescuedCount, setRescuedCount] = useState<Record<Country, number>>({
    NI: 0,
    GT: 0,
  })

  const incidents = incidentsQuery.data ?? NO_INCIDENTS
  const actions = actionsQuery.data ?? NO_ACTIONS

  const rows = useMemo(
    () => sortQueue(buildTriageRows(incidents, actions)),
    [incidents, actions]
  )
  // Sobre todas las filas: un filtro no debe esconder el aviso.
  const sharedOrders = useMemo(() => findSharedOrders(rows), [rows])
  const matchingRows = useMemo(
    () => filterByAttributes(rows, filters),
    [rows, filters]
  )
  const visibleRows = useMemo(
    () => filterByView(matchingRows, filters.view),
    [matchingRows, filters.view]
  )
  const counts: Record<TriageView, number> = {
    pendientes: filterByView(matchingRows, 'pendientes').length,
    verificacion: filterByView(matchingRows, 'verificacion').length,
    cerradas: filterByView(matchingRows, 'cerradas').length,
    todas: matchingRows.length,
  }
  const selectedRow = rows.find((row) => row.incident_id === selectedId) ?? null

  const queries = [incidentsQuery, actionsQuery, cascadesQuery, roiQuery]
  const isFetching = queries.some((query) => query.isFetching)
  const isLoading = queries.some((query) => query.isLoading)
  const error = queries.find((query) => query.error)?.error
  // Si falla una recarga, lo ya cargado sigue a la vista debajo del aviso.
  const hasData = queries.every((query) => query.data)

  /** Una sola escritura a la vez por incidencia; avisa si el webhook falla. */
  const run = useCallback(
    async (id: string, kind: BusyKind, task: () => Promise<void>) => {
      if (inFlight.current.has(id)) return
      inFlight.current.add(id)
      setBusy((current) => ({ ...current, [id]: kind }))
      try {
        await task()
      } catch (err) {
        if (err instanceof AlreadyProcessedError) {
          toast.info('Esta incidencia ya fue atendida; actualizando bandeja')
          await refresh()
        } else {
          toast.error(ERROR_TITLES[kind], { description: describeError(err) })
        }
      } finally {
        inFlight.current.delete(id)
        setBusy((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
      }
    },
    [refresh]
  )

  const handleReanalyze = useCallback(
    (row: TriageRow) =>
      void run(row.incident_id, 'reanalyze', async () => {
        const { requires_human, triage } = await reanalyze(row.incident_id)
        const lane = LANE_LABELS[requires_human ? 'escalacion' : 'rapido']
        toast.success(`${row.order_code} analizada: ${lane}`, {
          description: describeAnalysis(triage),
        })
      }),
    [run, reanalyze]
  )

  const handleDispatch = useCallback(
    (row: TriageRow, draft: ReplyDraft) => {
      if (!row.action) return
      const { ready, compensation } = checkDraft(draft, row.action)
      if (!ready) return
      void run(row.incident_id, 'dispatch', async () => {
        await dispatch({
          incidentId: row.incident_id,
          message: draft.message,
          compensation,
        })
        toast.success(`Respuesta de ${row.order_code} enviada`, {
          description:
            'Quedó en verificación hasta conocer el fin de la orden.',
          action: {
            label: 'Ver',
            onClick: () =>
              setFilters({ ...INITIAL_FILTERS, view: 'verificacion' }),
          },
        })
      })
    },
    [run, dispatch]
  )

  const handleOutcome = useCallback(
    (row: TriageRow, outcome: OrderOutcome) =>
      void run(row.incident_id, 'outcome', async () => {
        await sendOutcome({ incidentId: row.incident_id, outcome })
        if (outcome === 'entregada') {
          setRescuedCount((count) => ({
            ...count,
            [row.country]: count[row.country] + 1,
          }))
        }
        toast.success(`Orden ${row.order_code} ${OUTCOME_TOASTS[outcome]}`)
      }),
    [run, sendOutcome]
  )

  const handleSimulate = async (input: SimulationInput) => {
    try {
      const result = await simulate(input)
      setArrivedIds(result.simulated_incident_ids ?? [result.incident_id])
      // Un filtro activo podría esconder justo lo que acaba de entrar.
      setFilters(INITIAL_FILTERS)
      const lane = LANE_LABELS[result.requires_human ? 'escalacion' : 'rapido']
      toast.success(`${result.triage.order_code} entró en ${lane}`, {
        description: describeAnalysis(result.triage),
        action: {
          label: 'Abrir',
          onClick: () => setSelectedId(result.incident_id),
        },
      })
    } catch (err) {
      toast.error('No se pudo simular la incidencia', {
        description: describeError(err),
      })
    }
  }

  const handleDraftChange = useCallback(
    (actionId: string, draft: ReplyDraft) =>
      setDrafts((current) => ({ ...current, [actionId]: draft })),
    []
  )

  // Sin esta limpieza, el aviso de llegada se repetiría al volver a la pestaña.
  const handleFiltersChange = (next: Filters) => {
    setArrivedIds([])
    setFilters(next)
  }

  const handleRefresh = () => {
    for (const query of queries) void query.refetch()
  }

  return (
    <Main>
      <PageHeader
        title='Bandeja de Triage'
        description='Aprobá lo simple con un clic y revisá con calma lo que escala.'
        onRefresh={handleRefresh}
        refreshing={isFetching}
      >
        <SimulateMenu
          simulating={simulating}
          onSimulate={(input) => void handleSimulate(input)}
        />
      </PageHeader>

      {error ? <DataError error={error} onRetry={handleRefresh} /> : null}
      {error && !hasData ? null : (
        <div className={cn('flex flex-col gap-6', error && 'mt-6')}>
          <CascadeBanner
            alerts={cascadesQuery.data ?? NO_ALERTS}
            actions={actions}
            rows={rows}
            onOpenIncident={setSelectedId}
          />

          {isLoading ? (
            <TriageKpisSkeleton />
          ) : (
            <TriageKpis
              rows={rows}
              roi={roiQuery.data ?? NO_ROI}
              rescuedCount={rescuedCount}
            />
          )}

          <Card className='animate-entrada gap-0 overflow-hidden py-0'>
            <div className='flex flex-wrap items-center gap-3 border-b px-4 py-3.5 @2xl/content:px-5'>
              <h2 className='sr-only'>Incidencias</h2>
              {isLoading ? null : (
                <>
                  <ViewSwitch
                    view={filters.view}
                    counts={counts}
                    onChange={(view) =>
                      handleFiltersChange({ ...filters, view })
                    }
                  />
                  <div className='flex w-full flex-wrap items-center gap-2 @3xl/content:ms-auto @3xl/content:w-auto'>
                    <TriageFilters
                      filters={filters}
                      onChange={handleFiltersChange}
                    />
                    <ExportMenu
                      rows={visibleRows}
                      roi={roiQuery.data ?? NO_ROI}
                      filters={filters}
                    />
                  </div>
                </>
              )}
            </div>
            {isLoading ? (
              <div className='grid gap-3 p-5 @4xl/content:grid-cols-2'>
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className='h-36' />
                ))}
              </div>
            ) : (
              <LaneBoard
                view={filters.view}
                rows={visibleRows}
                selectedId={selectedId}
                busy={busy}
                drafts={drafts}
                phones={phones}
                sharedOrders={sharedOrders}
                arrivedIds={arrivedIds}
                onOpen={setSelectedId}
                onReanalyze={handleReanalyze}
                onDispatch={handleDispatch}
                onOutcome={handleOutcome}
              />
            )}
          </Card>
        </div>
      )}

      <TriageSheet
        row={selectedRow}
        busy={busy}
        drafts={drafts}
        phones={phones}
        sharedOrders={sharedOrders}
        onPhoneChange={(id, phone) =>
          setPhones((current) => ({ ...current, [id]: phone }))
        }
        onReanalyze={handleReanalyze}
        onDraftChange={handleDraftChange}
        onDispatch={handleDispatch}
        onOutcome={handleOutcome}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null)
        }}
      />
    </Main>
  )
}

function describeAnalysis({
  protocol_applied,
  analysis_source,
}: Pick<AgentAction, 'protocol_applied' | 'analysis_source'>) {
  return [
    protocol_applied && formatProtocol(protocol_applied),
    analysis_source && formatSource(analysis_source),
  ]
    .filter(Boolean)
    .join(' · ')
}

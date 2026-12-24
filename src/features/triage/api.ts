import { useCallback } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { getSupabase } from '@/lib/supabase'
import {
  type AgentAction,
  type CascadeAlert,
  type DispatchInput,
  type IncidentContext,
  type OrderOutcomeInput,
  type RoiVerifiedSummary,
  type SimulationInput,
  type TriageWebhookResponse,
} from './types'

export const queryKeys = {
  incidents: ['incident_context'] as const,
  actions: ['agent_actions'] as const,
  cascades: ['cascade_alerts'] as const,
  roi: ['roi_verified_summary'] as const,
}

export async function fetchIncidents(): Promise<IncidentContext[]> {
  const { data, error } = await getSupabase()
    .from('incident_context')
    .select('*')
    .order('incident_created_at', { ascending: false })

  if (error) {
    throw new Error(`No se pudo leer incident_context: ${error.message}`)
  }

  return (data ?? []) as IncidentContext[]
}

export async function fetchAgentActions(): Promise<AgentAction[]> {
  const { data, error } = await getSupabase()
    .from('agent_actions')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`No se pudo leer agent_actions: ${error.message}`)
  }

  return (data ?? []) as AgentAction[]
}

export async function fetchCascadeAlerts(): Promise<CascadeAlert[]> {
  const { data, error } = await getSupabase()
    .from('cascade_alerts')
    .select('*')
    .order('latest_incident_at', { ascending: false })

  if (error) {
    throw new Error(`No se pudo leer cascade_alerts: ${error.message}`)
  }

  return (data ?? []) as CascadeAlert[]
}

export async function fetchRoiSummary(): Promise<RoiVerifiedSummary[]> {
  const { data, error } = await getSupabase()
    .from('roi_verified_summary')
    .select('*')

  if (error) {
    throw new Error(`No se pudo leer roi_verified_summary: ${error.message}`)
  }

  return (data ?? []) as RoiVerifiedSummary[]
}

/** Otra pestaña u operador llegó antes: no es una falla, solo hay que recargar. */
export class AlreadyProcessedError extends Error {
  constructor() {
    super('Esta incidencia ya fue atendida')
    this.name = 'AlreadyProcessedError'
  }
}

type WebhookPayload = {
  ok: boolean
  error?: string
  already_processed?: boolean
}

async function postWebhook<T extends WebhookPayload>(
  name: 'VITE_N8N_TRIAGE_WEBHOOK' | 'VITE_N8N_RESOLVE_WEBHOOK',
  body: Record<string, unknown>
): Promise<T> {
  const webhookUrl = import.meta.env[name]

  if (!webhookUrl) {
    throw new Error(`Falta ${name} en .env.local`)
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const payload = (await response.json().catch(() => null)) as T | null

  // Va primero: el aviso puede llegar con estado 200 y ok en true.
  if (
    name === 'VITE_N8N_RESOLVE_WEBHOOK' &&
    (response.status === 409 || payload?.already_processed === true)
  ) {
    throw new AlreadyProcessedError()
  }

  if (!response.ok || !payload?.ok) {
    throw new Error(
      payload?.error ?? `El webhook respondió con estado ${response.status}`
    )
  }

  return payload
}

export function simulateIncident({
  scenario,
  country,
  aiFailure,
}: SimulationInput) {
  return postWebhook<TriageWebhookResponse>('VITE_N8N_TRIAGE_WEBHOOK', {
    simulate_scenario: scenario,
    country,
    simulate_ai_failure: aiFailure,
  })
}

export function reanalyzeIncident(incidentId: string) {
  return postWebhook<TriageWebhookResponse>('VITE_N8N_TRIAGE_WEBHOOK', {
    incident_id: incidentId,
    force_reanalyze: true,
  })
}

export function dispatchReply({
  incidentId,
  message,
  compensation,
}: DispatchInput) {
  return postWebhook('VITE_N8N_RESOLVE_WEBHOOK', {
    action_type: 'dispatch',
    incident_id: incidentId,
    sent_message: message,
    compensation_cost: compensation,
    delivery_channel: 'whatsapp_simulado',
  })
}

export function sendOrderOutcome({ incidentId, outcome }: OrderOutcomeInput) {
  return postWebhook('VITE_N8N_RESOLVE_WEBHOOK', {
    action_type: 'order_outcome',
    incident_id: incidentId,
    final_order_status: outcome,
  })
}

export function useIncidents() {
  return useQuery({ queryKey: queryKeys.incidents, queryFn: fetchIncidents })
}

export function useAgentActions() {
  return useQuery({ queryKey: queryKeys.actions, queryFn: fetchAgentActions })
}

export function useCascadeAlerts() {
  return useQuery({ queryKey: queryKeys.cascades, queryFn: fetchCascadeAlerts })
}

export function useRoiSummary() {
  return useQuery({ queryKey: queryKeys.roi, queryFn: fetchRoiSummary })
}

function refreshAll(queryClient: QueryClient) {
  return Promise.all(
    Object.values(queryKeys).map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  )
}

export function useRefreshTriage() {
  const queryClient = useQueryClient()
  return useCallback(() => refreshAll(queryClient), [queryClient])
}

/** Cada escritura termina recién cuando los datos en pantalla ya son nuevos. */
function useWebhookMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await refreshAll(queryClient)
    },
  })
}

export const useSimulateMutation = () => useWebhookMutation(simulateIncident)
export const useReanalyzeMutation = () => useWebhookMutation(reanalyzeIncident)
export const useDispatchMutation = () => useWebhookMutation(dispatchReply)
export const useOrderOutcomeMutation = () =>
  useWebhookMutation(sendOrderOutcome)

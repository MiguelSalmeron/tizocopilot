export type Currency = 'NIO' | 'GTQ'
export type Country = 'NI' | 'GT'
export type IncidentStatus =
  | 'nueva'
  | 'en_proceso'
  | 'atendida_en_verificacion'
  | 'reabierta'
  | 'resuelta'
export type VerificationStatus =
  | 'en_espera'
  | 'verificada_rescatada'
  | 'perdida_cancelada'
  | 'reabierta'
export type Priority = 'alta' | 'media' | 'baja'
export type ReportedByType = 'comercio' | 'cliente' | 'repartidor' | 'sistema'
export type AnalysisSource = 'gemini' | 'fallback_rules'
export type Protocol =
  | 'retraso_simple'
  | 'pago_monto_alto'
  | 'rescate_critico'
  | 'incidente_cascada'

/** Dónde espera cada incidencia. Se deriva del estado y de needs_human. */
export type Lane =
  | 'rapido'
  | 'escalacion'
  | 'sin_analizar'
  | 'verificacion'
  | 'cerrada'

export type IncidentContext = {
  incident_id: string
  order_id: string | null
  reported_by_type: ReportedByType
  description: string
  incident_status: IncidentStatus
  order_code: string
  country: Country
  city: string
  merchant_name: string
  customer_name: string
  /** Solo dígitos con código de país, por ejemplo 50588887777. */
  customer_phone?: string | null
  courier_name: string
  amount: number
  currency: Currency
  order_status: string
  promised_at: string
  delay_minutes_calc: number
  incident_created_at: string
  /** La vista todavía no la expone; si aparece, sirve de respaldo de sent_at. */
  updated_at?: string | null
  verification_status: VerificationStatus | null
  compensation_cost: number | null
  sent_message: string | null
  sent_at: string | null
  verified_at: string | null
  draft_edited: boolean | null
  delivery_channel: string | null
  cascade_alert: boolean | null
  cluster_id: string | null
  recent_merchant_incidents_30m: number | null
}

export type AgentAction = {
  id: string
  incident_id: string
  model: string
  prompt_version: string
  category: string
  priority: Priority
  priority_score: number
  reason: string
  recommended_action: string
  draft_reply: string
  needs_human: boolean
  minutes_saved: number
  protected_value: number
  created_at: string
  /** Nulo en los análisis anteriores al backend v2, igual que la latencia. */
  protocol_applied: Protocol | null
  analysis_source: AnalysisSource | null
  latency_ms: number | null
  max_compensation_allowed: number | null
  merchant_message: string | null
  cascade_alert: boolean | null
  cluster_id: string | null
}

export type CascadeAlert = {
  cluster_id: string
  country: Country
  city: string
  merchant_name: string
  open_count: number
  incident_ids: string[]
  total_amount_at_risk: number
  currency: Currency
  latest_incident_at: string
}

/** Una fila por país. Las tasas y el promedio son nulos si aún no hay casos. */
export type RoiVerifiedSummary = {
  country: Country
  currency: Currency
  incidencias_atendidas: number
  en_verificacion_count: number
  valor_en_verificacion: number
  verificadas_rescatadas_count: number
  valor_protegido_neto_confirmado: number
  perdidas_canceladas_count: number
  valor_perdido: number
  reabiertas_count: number
  tasa_rescate_real_pct: number | null
  tasa_aprobacion_sin_edicion_pct: number | null
  avg_response_minutes_real: number | null
  minutos_ahorrados_sql: number
  fallback_executions_count: number
}

export type TriageRow = IncidentContext & {
  action: AgentAction | null
}

export type TriageView = 'pendientes' | 'verificacion' | 'cerradas' | 'todas'

export type TriageFilters = {
  view: TriageView
  country: Country | 'all'
  priority: Priority | 'all'
}

/** Lo que el operador lleva escrito para una incidencia, aún sin enviar. */
export type ReplyDraft = {
  message: string
  /** Texto del campo, para no pelear con lo que se está tecleando. */
  compensation: string
}

export type SimulationScenario =
  | 'retraso_simple'
  | 'pago_monto_alto'
  | 'rescate_critico'
  | 'cascada'
  | 'direccion_incorrecta'
  | 'repartidor_no_recoge'
  | 'cliente_inalcanzable'
  | 'entrega_parcial'

export type SimulationInput = {
  scenario: SimulationScenario
  country: Country
  aiFailure: boolean
}

export type OrderOutcome = 'entregada' | 'cancelada' | 'reabierta'

export type DispatchInput = {
  incidentId: string
  message: string
  compensation: number
}

export type OrderOutcomeInput = {
  incidentId: string
  outcome: OrderOutcome
}

export type TriageWebhookResponse = {
  ok: boolean
  incident_id: string
  incident_status: IncidentStatus
  requires_human: boolean
  simulated_incident_ids?: string[]
  triage: Pick<
    AgentAction,
    'category' | 'priority' | 'protocol_applied' | 'analysis_source'
  > & { order_code: string }
  error?: string
}

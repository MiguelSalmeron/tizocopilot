import {
  COUNTRIES,
  COUNTRY_LABELS,
  LANE_LABELS,
  PRIORITY_LABELS,
  REPORTED_BY_LABELS,
} from './constants'
import { toUsd } from './currency'
import { peekExchangeRates } from './exchange-rates'
import {
  type RoiVerifiedSummary,
  type TriageFilters,
  type TriageRow,
} from './types'
import {
  formatCategory,
  formatProtocol,
  formatSource,
  laneOf,
  statusOf,
} from './utils'

export type ExportCell = string | number | boolean | Date | null

type ExportColumn = {
  key: string
  header: string
  width: number
  value: (row: TriageRow) => ExportCell
}

export type ExportInput = {
  /** Lo que se ve en la bandeja: pestaña y filtros ya aplicados. */
  rows: TriageRow[]
  roi: RoiVerifiedSummary[]
  filters: TriageFilters
}

const toDate = (value: string | null) => {
  const date = new Date(value ?? '')
  return value && !Number.isNaN(date.getTime()) ? date : null
}

export const EXPORT_COLUMNS: ExportColumn[] = [
  { key: 'orden', header: 'Orden', width: 14, value: (r) => r.order_code },
  {
    key: 'pais',
    header: 'País',
    width: 12,
    value: (r) => COUNTRY_LABELS[r.country],
  },
  { key: 'ciudad', header: 'Ciudad', width: 20, value: (r) => r.city },
  {
    key: 'comercio',
    header: 'Comercio',
    width: 28,
    value: (r) => r.merchant_name,
  },
  {
    key: 'cliente',
    header: 'Cliente',
    width: 20,
    value: (r) => r.customer_name,
  },
  {
    key: 'repartidor',
    header: 'Repartidor',
    width: 20,
    value: (r) => r.courier_name,
  },
  {
    key: 'reportado_por',
    header: 'Reportado por',
    width: 14,
    value: (r) => REPORTED_BY_LABELS[r.reported_by_type] ?? r.reported_by_type,
  },
  {
    key: 'descripcion',
    header: 'Descripción',
    width: 50,
    value: (r) => r.description,
  },
  { key: 'monto', header: 'Monto', width: 12, value: (r) => Number(r.amount) },
  { key: 'moneda', header: 'Moneda', width: 9, value: (r) => r.currency },
  {
    key: 'estado',
    header: 'Estado',
    width: 15,
    value: (r) => statusOf(r).label,
  },
  {
    key: 'carril',
    header: 'Carril',
    width: 15,
    value: (r) => LANE_LABELS[laneOf(r)],
  },
  {
    key: 'estado_orden',
    header: 'Estado de la orden',
    width: 18,
    value: (r) => formatCategory(r.order_status),
  },
  {
    key: 'prometido',
    header: 'Prometido',
    width: 17,
    value: (r) => toDate(r.promised_at),
  },
  {
    key: 'retraso_min',
    header: 'Retraso (min)',
    width: 13,
    value: (r) => Number(r.delay_minutes_calc),
  },
  {
    key: 'prioridad',
    header: 'Prioridad',
    width: 11,
    value: (r) => (r.action ? PRIORITY_LABELS[r.action.priority] : null),
  },
  {
    key: 'puntaje',
    header: 'Puntaje',
    width: 9,
    value: (r) => r.action?.priority_score ?? null,
  },
  {
    key: 'categoria',
    header: 'Categoría',
    width: 14,
    value: (r) => (r.action ? formatCategory(r.action.category) : null),
  },
  {
    key: 'requiere_humano',
    header: 'Requiere humano',
    width: 16,
    value: (r) => r.action?.needs_human ?? null,
  },
  {
    key: 'motivo',
    header: 'Motivo',
    width: 50,
    value: (r) => r.action?.reason ?? null,
  },
  {
    key: 'accion_recomendada',
    header: 'Acción recomendada',
    width: 50,
    value: (r) => r.action?.recommended_action ?? null,
  },
  {
    key: 'protocolo',
    header: 'Protocolo',
    width: 22,
    value: (r) =>
      r.action?.protocol_applied
        ? formatProtocol(r.action.protocol_applied)
        : null,
  },
  {
    key: 'origen_analisis',
    header: 'Origen del análisis',
    width: 20,
    value: (r) =>
      r.action?.analysis_source ? formatSource(r.action.analysis_source) : null,
  },
  {
    key: 'latencia_ms',
    header: 'Latencia (ms)',
    width: 13,
    value: (r) => r.action?.latency_ms ?? null,
  },
  {
    key: 'compensacion_maxima',
    header: 'Compensación máxima',
    width: 20,
    value: (r) =>
      r.action ? Number(r.action.max_compensation_allowed) || 0 : null,
  },
  {
    key: 'compensacion',
    header: 'Compensación',
    width: 14,
    value: (r) => (r.sent_at ? Number(r.compensation_cost) || 0 : null),
  },
  {
    key: 'mensaje_enviado',
    header: 'Mensaje enviado',
    width: 50,
    value: (r) => r.sent_message,
  },
  {
    key: 'borrador_editado',
    header: 'Borrador editado',
    width: 16,
    value: (r) => r.draft_edited,
  },
  {
    key: 'enviado',
    header: 'Enviado',
    width: 17,
    value: (r) => toDate(r.sent_at),
  },
  {
    key: 'verificado',
    header: 'Verificado',
    width: 17,
    value: (r) => toDate(r.verified_at),
  },
  {
    key: 'cascada',
    header: 'Cascada',
    width: 34,
    value: (r) => r.cluster_id ?? r.action?.cluster_id ?? null,
  },
]

/** Agrupa por moneda: primero Nicaragua, después Guatemala. */
export function inTableOrder(rows: TriageRow[]) {
  return COUNTRIES.flatMap(({ code }) =>
    rows.filter((row) => row.country === code)
  )
}

/** Un acumulado por país: solo admite el filtro de país. */
export function buildRoiRecords({ roi, filters }: ExportInput) {
  const { rates } = peekExchangeRates()

  return COUNTRIES.filter(
    ({ code }) => filters.country === 'all' || filters.country === code
  ).map(({ code, currency }) => {
    const summary = roi.find((item) => item.currency === currency)
    const verifying = Number(summary?.valor_en_verificacion) || 0
    const safe = Number(summary?.valor_protegido_neto_confirmado) || 0
    const lost = Number(summary?.valor_perdido) || 0
    return {
      pais: COUNTRY_LABELS[code],
      moneda: currency,
      incidencias_atendidas: Number(summary?.incidencias_atendidas) || 0,
      minutos_ahorrados: Number(summary?.minutos_ahorrados_sql) || 0,
      valor_en_verificacion: verifying,
      valor_protegido_neto: safe,
      valor_perdido: lost,
      tasa_rescate_pct: summary?.tasa_rescate_real_pct ?? null,
      aprobacion_sin_edicion_pct:
        summary?.tasa_aprobacion_sin_edicion_pct ?? null,
      tiempo_real_promedio_min: summary?.avg_response_minutes_real ?? null,
      ejecuciones_respaldo: Number(summary?.fallback_executions_count) || 0,
      tasa_por_usd: rates[currency],
      valor_en_verificacion_usd: toUsd(verifying, currency, rates),
      valor_protegido_neto_usd: toUsd(safe, currency, rates),
      valor_perdido_usd: toUsd(lost, currency, rates),
    }
  })
}

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toText(cell: ExportCell) {
  if (cell === null) return ''
  if (cell instanceof Date) return formatDate(cell)
  if (typeof cell === 'boolean') return cell ? 'Sí' : 'No'
  if (typeof cell === 'number') return String(cell)
  // Descripciones y nombres vienen de terceros: sin esto, un texto que empiece
  // con "=" se ejecutaría como fórmula al abrir el archivo.
  return /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell
}

function toTextTable(rows: TriageRow[]) {
  return [
    EXPORT_COLUMNS.map((column) => column.header),
    ...inTableOrder(rows).map((row) =>
      EXPORT_COLUMNS.map((column) => toText(column.value(row)))
    ),
  ]
}

const BOM = '\uFEFF'

export function toCsv(rows: TriageRow[]) {
  const quote = (text: string) =>
    /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  return (
    BOM +
    toTextTable(rows)
      .map((line) => line.map(quote).join(','))
      .join('\r\n')
  )
}

export function toTsv(rows: TriageRow[]) {
  return toTextTable(rows)
    .map((line) => line.map((text) => text.replace(/\s+/g, ' ')).join('\t'))
    .join('\n')
}

export function toJson(input: ExportInput) {
  return JSON.stringify(
    {
      generado_en: new Date().toISOString(),
      filtros: {
        pais: input.filters.country,
        vista: input.filters.view,
        prioridad: input.filters.priority,
      },
      total: input.rows.length,
      incidencias: inTableOrder(input.rows).map((row) =>
        Object.fromEntries(
          EXPORT_COLUMNS.map((column) => [column.key, column.value(row)])
        )
      ),
      resumen_roi: buildRoiRecords(input),
    },
    null,
    2
  )
}

export function downloadFile(
  content: BlobPart,
  type: string,
  extension: string
) {
  const stamp = formatDate(new Date()).replace(' ', '-').replace(':', '')
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = `tizo-incidencias-${stamp}.${extension}`
  document.body.append(link)
  link.click()
  link.remove()
  // Firefox necesita la URL viva un instante después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

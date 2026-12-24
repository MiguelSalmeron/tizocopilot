import { type BadgeVariant } from '@/components/ui/badge'
import {
  type Country,
  type Currency,
  type IncidentStatus,
  type Lane,
  type OrderOutcome,
  type Priority,
  type Protocol,
  type SimulationScenario,
  type TriageView,
} from './types'

export const STATUS_LABELS: Record<IncidentStatus, string> = {
  nueva: 'Nueva',
  en_proceso: 'En proceso',
  atendida_en_verificacion: 'En verificación',
  reabierta: 'Reabierta',
  resuelta: 'Resuelta',
}

export const STATUS_VARIANT: Record<IncidentStatus, BadgeVariant> = {
  nueva: 'info',
  en_proceso: 'warning',
  atendida_en_verificacion: 'info',
  reabierta: 'danger',
  resuelta: 'success',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
}

export const PRIORITY_VARIANT: Record<Priority, BadgeVariant> = {
  alta: 'danger',
  media: 'warning',
  baja: 'neutral',
}

export const PROTOCOL_LABELS: Record<Protocol, string> = {
  retraso_simple: 'Retraso simple',
  pago_monto_alto: 'Pago o monto alto',
  rescate_critico: 'Rescate crítico',
  incidente_cascada: 'Incidente en cascada',
}

export const LANE_LABELS: Record<Lane, string> = {
  rapido: 'Carril rápido',
  escalacion: 'Escalación',
  sin_analizar: 'Sin analizar',
  verificacion: 'En verificación',
  cerrada: 'Cerradas',
}

export const VIEW_LABELS: Record<TriageView, string> = {
  pendientes: 'Por atender',
  verificacion: 'En verificación',
  cerradas: 'Cerradas',
  todas: 'Todas',
}

export const VIEW_LANES: Record<TriageView, Lane[]> = {
  pendientes: ['rapido', 'escalacion', 'sin_analizar'],
  verificacion: ['verificacion'],
  cerradas: ['cerrada'],
  todas: ['rapido', 'escalacion', 'sin_analizar', 'verificacion', 'cerrada'],
}

export const COUNTRY_LABELS: Record<Country, string> = {
  NI: 'Nicaragua',
  GT: 'Guatemala',
}

/** Orden fijo de lectura: cada país con su moneda, nunca mezclados. */
export const COUNTRIES: { code: Country; currency: Currency }[] = [
  { code: 'NI', currency: 'NIO' },
  { code: 'GT', currency: 'GTQ' },
]

export const REPORTED_BY_LABELS: Record<string, string> = {
  comercio: 'Comercio',
  cliente: 'Cliente',
  repartidor: 'Repartidor',
  sistema: 'Sistema',
}

export const SCENARIOS: {
  value: SimulationScenario
  label: string
  description: string
}[] = [
  {
    value: 'retraso_simple',
    label: 'Retraso simple',
    description: 'Demora corta con la orden en camino',
  },
  {
    value: 'pago_monto_alto',
    label: 'Pago o monto alto',
    description: 'Doble cobro que pide revisión',
  },
  {
    value: 'rescate_critico',
    label: 'Rescate crítico',
    description: 'Cliente a punto de cancelar',
  },
  {
    value: 'cascada',
    label: 'Tormenta en cascada',
    description: 'Tres órdenes del mismo comercio',
  },
  {
    value: 'direccion_incorrecta',
    label: 'Dirección incorrecta',
    description: 'El repartidor no encuentra el lugar',
  },
  {
    value: 'repartidor_no_recoge',
    label: 'Repartidor no recoge',
    description: 'La orden espera en el comercio',
  },
  {
    value: 'cliente_inalcanzable',
    label: 'Cliente inalcanzable (sin teléfono)',
    description: 'No hay número para contactarlo',
  },
  {
    value: 'entrega_parcial',
    label: 'Entrega parcial (faltante)',
    description: 'La orden llegó incompleta',
  },
]

export const ORDER_OUTCOMES: { value: OrderOutcome; label: string }[] = [
  { value: 'entregada', label: 'Entregada' },
  { value: 'cancelada', label: 'Cancelada' },
  { value: 'reabierta', label: 'Reabierta' },
]

/** Minutos que toma cada caso sin copiloto. Son los mismos que usa el SQL. */
export const MANUAL_BASELINES: { label: string; minutes: number }[] = [
  { label: 'Pago, fraude o cobro', minutes: 12 },
  { label: 'Entrega, retraso o dirección', minutes: 6 },
  { label: 'Producto dañado, faltante u otro', minutes: 9 },
]

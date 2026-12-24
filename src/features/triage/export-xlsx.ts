// Este módulo es el único que importa xlsx y se carga con import() al hacer
// clic en "Excel". No importarlo de forma estática desde ningún otro archivo.
import { utils, write, type WorkSheet } from 'xlsx'
import { peekExchangeRates } from './exchange-rates'
import {
  buildRoiRecords,
  EXPORT_COLUMNS,
  inTableOrder,
  type ExportInput,
} from './export'

const MONEY_FORMAT = '#,##0.00'
const DATE_FORMAT = 'yyyy-mm-dd hh:mm'

function formatColumn(sheet: WorkSheet, column: number, format: string) {
  const range = utils.decode_range(sheet['!ref'] ?? 'A1')
  for (let row = 1; row <= range.e.r; row += 1) {
    const cell = sheet[utils.encode_cell({ r: row, c: column })]
    if (cell && cell.t !== 's') cell.z = format
  }
}

function buildIncidentsSheet({ rows }: ExportInput) {
  const sheet = utils.aoa_to_sheet(
    [
      EXPORT_COLUMNS.map((column) => column.header),
      ...inTableOrder(rows).map((row) =>
        EXPORT_COLUMNS.map((column) => {
          const cell = column.value(row)
          return typeof cell === 'boolean' ? (cell ? 'Sí' : 'No') : cell
        })
      ),
    ],
    { dateNF: DATE_FORMAT }
  )
  sheet['!cols'] = EXPORT_COLUMNS.map(({ width }) => ({ wch: width }))
  sheet['!autofilter'] = { ref: sheet['!ref'] ?? 'A1' }
  for (const money of ['monto', 'compensacion_maxima', 'compensacion']) {
    formatColumn(
      sheet,
      EXPORT_COLUMNS.findIndex(({ key }) => key === money),
      MONEY_FORMAT
    )
  }
  return sheet
}

type RoiRecord = ReturnType<typeof buildRoiRecords>[number]

const ROI_COLUMNS: {
  key: keyof RoiRecord
  header: string
  money?: boolean
  /** Solo los conteos y los montos en USD se suman entre países. */
  summable?: boolean
}[] = [
  { key: 'pais', header: 'País' },
  { key: 'moneda', header: 'Moneda' },
  {
    key: 'incidencias_atendidas',
    header: 'Incidencias atendidas',
    summable: true,
  },
  { key: 'minutos_ahorrados', header: 'Minutos ahorrados', summable: true },
  {
    key: 'valor_en_verificacion',
    header: 'Valor en verificación',
    money: true,
  },
  {
    key: 'valor_protegido_neto',
    header: 'Valor protegido neto',
    money: true,
  },
  { key: 'valor_perdido', header: 'Valor perdido', money: true },
  { key: 'tasa_rescate_pct', header: 'Tasa de rescate (%)' },
  {
    key: 'aprobacion_sin_edicion_pct',
    header: 'Aprobación sin edición (%)',
  },
  { key: 'tiempo_real_promedio_min', header: 'Tiempo real promedio (min)' },
  {
    key: 'ejecuciones_respaldo',
    header: 'Ejecuciones en respaldo',
    summable: true,
  },
  { key: 'tasa_por_usd', header: 'Tasa por 1 USD', money: true },
  {
    key: 'valor_en_verificacion_usd',
    header: 'En verificación (USD)',
    money: true,
    summable: true,
  },
  {
    key: 'valor_protegido_neto_usd',
    header: 'Protegido neto (USD)',
    money: true,
    summable: true,
  },
  {
    key: 'valor_perdido_usd',
    header: 'Perdido (USD)',
    money: true,
    summable: true,
  },
]

function buildRoiSheet(input: ExportInput) {
  const records = buildRoiRecords(input)
  const sum = (key: keyof RoiRecord) =>
    Math.round(
      records.reduce((total, item) => total + Number(item[key]), 0) * 100
    ) / 100

  const table: (string | number | null)[][] = [
    ROI_COLUMNS.map(({ header }) => header),
    ...records.map((item) => ROI_COLUMNS.map(({ key }) => item[key])),
  ]

  // El total solo tiene sentido con ambos países y solo se suma en USD.
  if (records.length > 1) {
    table.push(
      ROI_COLUMNS.map(({ key, summable }) => {
        if (key === 'pais') return 'Total regional'
        if (key === 'moneda') return 'USD'
        return summable ? sum(key) : null
      })
    )
  }

  table.push(
    [],
    [
      'Acumulado por país: respeta el filtro de país, no la pestaña ni la prioridad.',
    ],
    [
      peekExchangeRates().source === 'live'
        ? 'Equivalentes en USD calculados con las tasas vigentes al exportar.'
        : 'Equivalentes en USD calculados con tasas referenciales.',
    ]
  )

  const sheet = utils.aoa_to_sheet(table)
  sheet['!cols'] = ROI_COLUMNS.map(({ header }) => ({
    wch: Math.max(14, header.length + 2),
  }))
  ROI_COLUMNS.forEach(({ money }, column) => {
    if (money) formatColumn(sheet, column, MONEY_FORMAT)
  })
  return sheet
}

export function buildWorkbook(input: ExportInput): ArrayBuffer {
  const book = utils.book_new()
  utils.book_append_sheet(book, buildIncidentsSheet(input), 'Incidencias')
  utils.book_append_sheet(book, buildRoiSheet(input), 'Resumen_ROI')
  return write(book, { type: 'array', bookType: 'xlsx', compression: true })
}

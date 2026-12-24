import { useState } from 'react'
import {
  Braces,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { describeError } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { VIEW_LABELS } from '../constants'
import { downloadFile, toCsv, toJson, toTsv, type ExportInput } from '../export'

const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

type ExportMenuProps = ExportInput & { className?: string }

export function ExportMenu({ className, ...input }: ExportMenuProps) {
  const [preparing, setPreparing] = useState(false)

  const count = input.rows.length
  const countLabel = count === 1 ? '1 incidencia' : `${count} incidencias`
  const isFiltered =
    input.filters.country !== 'all' || input.filters.priority !== 'all'

  const notifyDownload = (format: string) =>
    toast.success(`${format} descargado`, { description: countLabel })

  const handleExcel = async () => {
    setPreparing(true)
    try {
      const { buildWorkbook } = await import('../export-xlsx')
      downloadFile(buildWorkbook(input), XLSX_TYPE, 'xlsx')
      notifyDownload('Excel')
    } catch (error) {
      toast.error('No se pudo generar el Excel', {
        description: describeError(error),
      })
    } finally {
      setPreparing(false)
    }
  }

  const handleCsv = () => {
    downloadFile(toCsv(input.rows), 'text/csv;charset=utf-8', 'csv')
    notifyDownload('CSV')
  }

  const handleJson = () => {
    downloadFile(toJson(input), 'application/json', 'json')
    notifyDownload('JSON')
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(toTsv(input.rows))
      toast.success(`Tabla copiada: ${countLabel}`, {
        description: 'Abrí una hoja nueva y pegala en la celda A1.',
        duration: 12_000,
        action: (
          <a
            href='https://sheets.new'
            target='_blank'
            rel='noreferrer'
            className='ms-auto shrink-0 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover'
          >
            Abrir Sheets
          </a>
        ),
      })
    } catch {
      toast.error('No se pudo copiar la tabla', {
        description: 'El navegador bloqueó el portapapeles. Probá con el CSV.',
      })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant='outline'
          className={className}
          disabled={!count || preparing}
        >
          {preparing ? <Loader2 className='animate-spin' /> : <Download />}
          {preparing ? 'Preparando…' : 'Exportar'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>
          {VIEW_LABELS[input.filters.view]}: {countLabel}
          {isFiltered ? ' con los filtros activos' : ''}
        </DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => void handleExcel()}>
          <FileSpreadsheet />
          Excel (.xlsx)
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleCsv}>
          <FileText />
          CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleJson}>
          <Braces />
          JSON
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void handleCopy()}>
          <ClipboardCopy />
          Copiar para Google Sheets
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

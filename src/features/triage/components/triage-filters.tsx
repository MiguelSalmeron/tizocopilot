import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { COUNTRY_LABELS, PRIORITY_LABELS, VIEW_LABELS } from '../constants'
import {
  type Country,
  type Priority,
  type TriageFilters,
  type TriageView,
} from '../types'

const TRIGGER_CLASS = 'w-full @3xl/content:w-40'

type TriageFiltersProps = {
  filters: TriageFilters
  onChange: (filters: TriageFilters) => void
}

export function TriageFilters({ filters, onChange }: TriageFiltersProps) {
  const isFiltered = filters.country !== 'all' || filters.priority !== 'all'

  return (
    <div className='grid w-full grid-cols-2 gap-2 @3xl/content:flex @3xl/content:w-auto @3xl/content:items-center'>
      <Select
        value={filters.country}
        onValueChange={(value) =>
          onChange({ ...filters, country: value as Country | 'all' })
        }
      >
        <SelectTrigger className={TRIGGER_CLASS} aria-label='Filtrar por país'>
          <SelectValue placeholder='País' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='all'>Todos los países</SelectItem>
          <SelectItem value='NI'>{COUNTRY_LABELS.NI}</SelectItem>
          <SelectItem value='GT'>{COUNTRY_LABELS.GT}</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.priority}
        onValueChange={(value) =>
          onChange({ ...filters, priority: value as Priority | 'all' })
        }
      >
        <SelectTrigger
          className={TRIGGER_CLASS}
          aria-label='Filtrar por prioridad'
        >
          <SelectValue placeholder='Prioridad' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='all'>Toda prioridad</SelectItem>
          <SelectItem value='alta'>{PRIORITY_LABELS.alta}</SelectItem>
          <SelectItem value='media'>{PRIORITY_LABELS.media}</SelectItem>
          <SelectItem value='baja'>{PRIORITY_LABELS.baja}</SelectItem>
        </SelectContent>
      </Select>

      {isFiltered ? (
        <Button
          variant='ghost'
          size='sm'
          onClick={() =>
            onChange({ ...filters, country: 'all', priority: 'all' })
          }
        >
          <X />
          Limpiar
        </Button>
      ) : null}
    </div>
  )
}

type ViewSwitchProps = {
  view: TriageView
  counts: Record<TriageView, number>
  onChange: (view: TriageView) => void
}

export function ViewSwitch({ view, counts, onChange }: ViewSwitchProps) {
  return (
    <div
      role='group'
      aria-label='Etapa de las incidencias'
      className='grid w-full grid-cols-2 rounded-lg border bg-muted p-0.5 @lg/content:flex @lg/content:w-auto'
    >
      {(Object.keys(VIEW_LABELS) as TriageView[]).map((option) => (
        <button
          key={option}
          type='button'
          aria-pressed={view === option}
          onClick={() => onChange(option)}
          className={cn(
            'h-7.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap outline-hidden transition-[background-color,color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @2xl/content:px-3',
            view === option
              ? 'bg-card text-foreground shadow-button'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {VIEW_LABELS[option]}{' '}
          <span className='tabular-nums opacity-70'>{counts[option]}</span>
        </button>
      ))}
    </div>
  )
}

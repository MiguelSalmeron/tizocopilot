import { useState } from 'react'
import { ChevronDown, FlaskConical, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { COUNTRIES, COUNTRY_LABELS, SCENARIOS } from '../constants'
import { type Country, type SimulationInput } from '../types'

type SimulateMenuProps = {
  simulating: boolean
  onSimulate: (input: SimulationInput) => void
}

export function SimulateMenu({ simulating, onSimulate }: SimulateMenuProps) {
  const [country, setCountry] = useState<Country>('NI')
  const [aiFailure, setAiFailure] = useState(false)

  // País y fallo son ajustes previos: elegirlos no cierra el menú.
  const keepOpen = (event: Event) => event.preventDefault()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={simulating}>
          {simulating ? <Loader2 className='animate-spin' /> : <FlaskConical />}
          {simulating ? 'Simulando…' : 'Simular nueva incidencia'}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-72'>
        <DropdownMenuLabel>País de la orden</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={country}
          onValueChange={(value) => setCountry(value as Country)}
          className='mx-1.5 mb-1.5 flex rounded-lg border bg-muted p-0.5'
        >
          {COUNTRIES.map(({ code }) => (
            <DropdownMenuRadioItem key={code} value={code} onSelect={keepOpen}>
              {COUNTRY_LABELS[code]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuCheckboxItem
          checked={aiFailure}
          onCheckedChange={setAiFailure}
          onSelect={keepOpen}
        >
          Simular fallo de IA
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {SCENARIOS.map(({ value, label, description }) => (
          <DropdownMenuItem
            key={value}
            className='flex-col items-start gap-0.5'
            onSelect={() => onSimulate({ scenario: value, country, aiFailure })}
          >
            <span className='font-medium'>{label}</span>
            <span className='text-xs text-muted-foreground'>{description}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

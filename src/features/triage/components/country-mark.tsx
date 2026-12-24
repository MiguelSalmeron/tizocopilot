import { cn } from '@/lib/utils'
import { type Country } from '../types'

/**
 * Monograma de país: Nicaragua sólido, Guatemala en contorno. Se distinguen por
 * forma y no por color, que queda reservado para estados y prioridades.
 */
export function CountryMark({
  country,
  className,
}: {
  country: Country
  className?: string
}) {
  return (
    <span
      aria-hidden='true'
      className={cn(
        'inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-md border-[1.5px] border-foreground font-display text-xs leading-none font-semibold',
        country === 'NI'
          ? 'bg-foreground text-background'
          : 'bg-transparent text-foreground',
        className
      )}
    >
      {country}
    </span>
  )
}

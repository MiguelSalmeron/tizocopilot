import { type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

type PageHeaderProps = {
  title: string
  description: string
  onRefresh?: () => void
  refreshing?: boolean
  /** Acciones propias de la vista, a la derecha de Actualizar. */
  children?: ReactNode
}

export function PageHeader({
  title,
  description,
  onRefresh,
  refreshing = false,
  children,
}: PageHeaderProps) {
  return (
    <header className='mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3'>
      <div className='space-y-1'>
        <h1 className='text-2xl leading-tight font-bold tracking-tight'>
          {title}
        </h1>
        <p className='max-w-[65ch] text-sm text-muted-foreground'>
          {description}
        </p>
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        {onRefresh ? (
          <Button variant='outline' onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={cn(refreshing && 'animate-spin')} />
            Actualizar
          </Button>
        ) : null}
        {children}
      </div>
    </header>
  )
}

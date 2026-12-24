import { cn } from '@/lib/utils'

// `self-start` y `shrink-0` son los que protegen la proporción: dentro de un
// contenedor flex, `w-auto` por sí solo se estira al ancho disponible.
const WORDMARK_CLASS =
  'h-7 w-auto max-w-none shrink-0 self-start object-contain object-left'

/**
 * Wordmark oficial (585 × 264): negro en modo claro, blanco en modo oscuro.
 * El cambio es por CSS, así no parpadea ni provoca renders al alternar el tema.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <>
      <img
        src='/brand/tizo-wordmark-negro.png'
        alt='tizo'
        width={585}
        height={264}
        className={cn(WORDMARK_CLASS, 'dark:hidden', className)}
      />
      <img
        src='/brand/tizo-wordmark-blanco.png'
        alt='tizo'
        width={585}
        height={264}
        className={cn(WORDMARK_CLASS, 'hidden dark:block', className)}
      />
    </>
  )
}

export function BrandIcon({ className }: { className?: string }) {
  return (
    <img
      src='/brand/tizo-icono-96.png'
      alt='tizo'
      width={96}
      height={96}
      className={cn('size-8 shrink-0 object-contain', className)}
    />
  )
}

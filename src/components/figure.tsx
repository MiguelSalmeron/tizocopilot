import { cn } from '@/lib/utils'

/**
 * Cifra en Poppins con ancho tabular.
 * Poppins no incluye la función OpenType `tnum`, así que `tabular-nums` no
 * tiene efecto: cada dígito ocupa acá una celda fija. Para lectores de pantalla
 * se expone el valor completo.
 */
export function Figure({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  return (
    <span className={cn('font-display whitespace-nowrap', className)}>
      <span className='sr-only'>{value}</span>
      <span aria-hidden='true'>
        {Array.from(value, (char, index) =>
          /\d/.test(char) ? (
            <span key={index} className='inline-block w-[0.62em] text-center'>
              {char}
            </span>
          ) : (
            char
          )
        )}
      </span>
    </span>
  )
}

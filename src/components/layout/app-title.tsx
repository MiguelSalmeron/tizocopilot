import { Link } from '@tanstack/react-router'
import { useSidebar } from '@/components/ui/sidebar'
import { BrandIcon, Wordmark } from '@/components/brand'

/** Cabecera de marca: wordmark con subtítulo, o el ícono al colapsar. */
export function AppTitle() {
  const { setOpenMobile } = useSidebar()

  return (
    <Link
      to='/'
      aria-label='tizo Ops Copilot, ir a la bandeja'
      onClick={() => setOpenMobile(false)}
      className='flex h-16 items-center rounded-lg px-2 outline-hidden group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 focus-visible:ring-2 focus-visible:ring-sidebar-ring'
    >
      <BrandIcon className='hidden group-data-[collapsible=icon]:block' />
      <span className='flex flex-col gap-2 group-data-[collapsible=icon]:hidden'>
        <Wordmark />
        <span className='text-xs leading-none font-medium whitespace-nowrap text-muted-foreground'>
          Ops Copilot · NI y GT
        </span>
      </span>
    </Link>
  )
}

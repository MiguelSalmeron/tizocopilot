import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Wordmark } from '@/components/brand'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'

export function AuthenticatedLayout() {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <SkipToMain />
      <AppSidebar />
      <SidebarInset className='@container/content min-w-0'>
        {/* En móvil el menú vive oculto: esta barra es la única forma de abrirlo */}
        <div className='sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card px-4 md:hidden'>
          <SidebarTrigger className='-ms-2 size-10' />
          <Wordmark className='h-6 self-center' />
        </div>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}

import { Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from 'lucide-react'
import { useTheme } from '@/context/theme-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { navItems } from './data/sidebar-data'
import { NavGroup } from './nav-group'

export function AppSidebar() {
  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader>
        <AppTitle />
      </SidebarHeader>
      <SidebarContent>
        <NavGroup items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarControls />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function SidebarControls() {
  const { theme, toggleTheme } = useTheme()
  const { isMobile, state, toggleSidebar } = useSidebar()

  const themeLabel = theme === 'dark' ? 'Modo claro' : 'Modo oscuro'
  const ThemeIcon = theme === 'dark' ? Sun : Moon

  const panelLabel = isMobile
    ? 'Cerrar menú'
    : state === 'expanded'
      ? 'Contraer menú'
      : 'Expandir menú'
  const PanelIcon = isMobile
    ? X
    : state === 'expanded'
      ? PanelLeftClose
      : PanelLeftOpen

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton onClick={toggleTheme} tooltip={themeLabel}>
          <ThemeIcon />
          <span>{themeLabel}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton onClick={toggleSidebar} tooltip={panelLabel}>
          <PanelIcon />
          <span>{panelLabel}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

import { BarChart3, Inbox, Network } from 'lucide-react'
import { type NavItem } from '../types'

export const navItems: NavItem[] = [
  { title: 'Bandeja de Triage', url: '/', icon: Inbox },
  { title: 'Impacto y ROI', url: '/roi', icon: BarChart3 },
  { title: 'Cómo funciona', url: '/arquitectura', icon: Network },
]

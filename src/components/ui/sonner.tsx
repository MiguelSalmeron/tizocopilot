import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useTheme } from '@/context/theme-provider'

export function Toaster({ ...props }: ToasterProps) {
  const { theme } = useTheme()

  return (
    <Sonner
      theme={theme}
      // Arriba al centro: abajo taparía las acciones del panel de detalle.
      position='top-center'
      containerAriaLabel='Notificaciones'
      className='toaster group [&_div[data-content]]:w-full'
      toastOptions={{
        closeButtonAriaLabel: 'Cerrar notificación',
        classNames: {
          success: '[&_[data-icon]]:text-success-ink',
          error: '[&_[data-icon]]:text-danger-ink',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          fontFamily: 'var(--font-sans)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

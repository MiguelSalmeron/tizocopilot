import { type ReactNode } from 'react'
import { Mail, MessageCircle, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  findPlaceholder,
  mailtoLink,
  parsePhone,
  telegramLink,
  whatsappLink,
} from '../utils'

type ContactChannelsProps = {
  orderCode: string
  phone: string
  onPhoneChange: (phone: string) => void
  /** Texto final para el cliente. Nulo si la incidencia no admite respuesta. */
  message: string | null
}

export function ContactChannels({
  orderCode,
  phone,
  onPhoneChange,
  message,
}: ContactChannelsProps) {
  const digits = parsePhone(phone)
  const invalid = Boolean(phone.trim()) && !digits
  const sendable = Boolean(message?.trim()) && !findPlaceholder(message ?? '')
  const text = sendable ? message : null

  return (
    <div className='space-y-3'>
      <div className='space-y-1.5'>
        <div className='flex flex-wrap items-baseline justify-between gap-x-3'>
          <label htmlFor='customer-phone' className='text-sm font-medium'>
            Teléfono
          </label>
          <span id='phone-hint' className='text-xs text-muted-foreground'>
            Editable para demo, no se guarda
          </span>
        </div>
        <Input
          id='customer-phone'
          type='tel'
          inputMode='tel'
          autoComplete='off'
          placeholder='+505 0000 0000'
          value={phone}
          aria-invalid={invalid}
          aria-describedby='phone-hint phone-notice'
          className='tabular-nums'
          onChange={(event) => onPhoneChange(event.target.value)}
        />
        <p
          id='phone-notice'
          aria-live='polite'
          className='text-xs text-danger-ink empty:hidden'
        >
          {digits
            ? null
            : invalid
              ? 'Número inválido: usá +505 o +502 y 8 dígitos.'
              : 'Falta el número para abrir WhatsApp.'}
        </p>
      </div>

      {message === null ? null : (
        <div className='space-y-2'>
          <div className='flex flex-wrap gap-2'>
            <ChannelLink
              href={text && digits ? whatsappLink(text, digits) : null}
              variant='outline'
            >
              <MessageCircle />
              Abrir en WhatsApp
            </ChannelLink>
            <ChannelLink href={text && telegramLink(text)} variant='ghost'>
              <Share2 />
              Telegram
            </ChannelLink>
            {/* mailto: en lugar de Resend, para mantener costo cero en el MVP. */}
            <ChannelLink
              href={text && mailtoLink(`Tu orden ${orderCode}`, text)}
              variant='ghost'
              sameTab
            >
              <Mail />
              Correo
            </ChannelLink>
          </div>
          {sendable ? null : (
            <p className='text-xs text-muted-foreground'>
              Completá la respuesta para usar estos canales.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Enlace real y no window.open: el navegador nunca lo bloquea como popup. Un
 * enlace no se puede deshabilitar, así que sin destino se muestra un botón.
 */
export function ChannelLink({
  href,
  variant,
  size,
  label,
  sameTab = false,
  children,
}: {
  href: string | null
  variant: 'outline' | 'ghost'
  size?: 'sm'
  /** Nombre accesible, cuando el texto visible se repite en varias tarjetas. */
  label?: string
  sameTab?: boolean
  children: ReactNode
}) {
  if (!href) {
    return (
      <Button variant={variant} size={size} aria-label={label} disabled>
        {children}
      </Button>
    )
  }

  return (
    <Button variant={variant} size={size} asChild>
      <a
        href={href}
        aria-label={label}
        {...(sameTab ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      >
        {children}
      </a>
    </Button>
  )
}

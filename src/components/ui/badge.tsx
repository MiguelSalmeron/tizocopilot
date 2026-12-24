import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap tabular-nums [&>svg]:size-3.5 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        info: 'bg-primary-soft text-primary-ink',
        success: 'bg-success-soft text-success-ink',
        warning: 'bg-warning-soft text-warning-ink',
        danger: 'bg-danger-soft text-danger-ink',
        neutral: 'bg-neutral-soft text-neutral-ink',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

const DOT_CLASS: Record<BadgeVariant, string> = {
  info: 'bg-primary dark:bg-primary-ink',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  neutral: 'bg-neutral',
}

function Badge({
  className,
  variant = 'neutral',
  dot = false,
  children,
  ...props
}: React.ComponentProps<'span'> & { variant?: BadgeVariant; dot?: boolean }) {
  return (
    <span
      data-slot='badge'
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden='true'
          className={cn('size-1.5 rounded-full', DOT_CLASS[variant])}
        />
      ) : null}
      {children}
    </span>
  )
}

export { Badge, type BadgeVariant }

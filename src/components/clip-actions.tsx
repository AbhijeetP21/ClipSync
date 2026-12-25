'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface ClipActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode
  label: string
  // Keep the text visible on small screens too (for the main action).
  alwaysShowLabel?: boolean
  tone?: 'default' | 'primary' | 'danger'
}

// The small buttons on a clip. On phones secondary actions show only their
// icon; the label stays as the accessible name and tooltip.
export const ClipAction = forwardRef<HTMLButtonElement, ClipActionProps>(function ClipAction(
  { icon, label, alwaysShowLabel = false, tone = 'default', className, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={alwaysShowLabel ? undefined : label}
      title={label}
      className={cn(
        'press inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium disabled:pointer-events-none disabled:opacity-50',
        tone === 'primary' && 'border bg-card hover:border-foreground/40 hover:bg-accent',
        tone === 'default' && 'text-muted-foreground hover:bg-accent hover:text-foreground',
        tone === 'danger' && 'text-muted-foreground hover:bg-danger-text/10 hover:text-danger-text',
        className
      )}
      {...props}
    >
      {icon}
      <span className={cn(!alwaysShowLabel && 'hidden sm:inline')}>{children ?? label}</span>
    </button>
  )
})

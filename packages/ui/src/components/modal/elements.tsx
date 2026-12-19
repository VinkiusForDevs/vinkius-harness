import type { ReactNode } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { TONE } from '@/lib/tone'



type CalloutTone = 'info' | 'success' | 'warning' | 'danger'

const CALLOUT_TONES: Record<CalloutTone, { band: string; icon: string; Icon: LucideIcon }> = {
  info: { band: TONE.info.notice, icon: TONE.info.text, Icon: Info },
  success: { band: TONE.success.notice, icon: TONE.success.text, Icon: CheckCircle2 },
  warning: { band: TONE.warning.notice, icon: TONE.warning.text, Icon: AlertTriangle },
  danger: { band: TONE.danger.notice, icon: TONE.danger.text, Icon: AlertCircle },
}

interface ModalCalloutProps {
  tone?: CalloutTone
  icon?: ReactNode
  title?: string
  children?: ReactNode
  className?: string
}

export function ModalCallout({ tone = 'info', icon, title, children, className }: ModalCalloutProps) {
  const t = CALLOUT_TONES[tone]
  return (
    <div className={cn('flex items-start gap-2.5 rounded-lg px-3.5 py-3', t.band, className)}>
      <span className={cn('mt-0.5 shrink-0 [&>svg]:size-4', t.icon)} aria-hidden="true">
        {icon ?? <t.Icon />}
      </span>
      <div className="min-w-0">
        {title && <p className={cn('text-sm font-semibold leading-5', t.icon)}>{title}</p>}
        {children && <p className={cn('text-sm leading-5 text-muted-foreground', title && 'mt-0.5')}>{children}</p>}
      </div>
    </div>
  )
}


interface FieldBlockProps {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
  className?: string
}

export function FieldBlock({ id, label, hint, error, children, className }: FieldBlockProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-sm font-medium text-foreground" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

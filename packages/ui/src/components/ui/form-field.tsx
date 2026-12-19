import type { ReactNode } from 'react'
import { CharacterCounter } from '@/components/ui/character-counter'
import { cn } from '@/lib/utils'

export function BoundedLabel({
  label,
  value,
  max,
}: {
  label: ReactNode
  value: number
  max: number
}) {
  return (
    <span className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <CharacterCounter value={value} max={max} />
    </span>
  )
}

export interface FormFieldProps {
  label?: ReactNode
  htmlFor?: string
  hint?: ReactNode
  quiet?: boolean
  orientation?: 'column' | 'row'
  className?: string
  children: ReactNode
}

export function FormField({
  label,
  htmlFor,
  hint,
  quiet = false,
  orientation = 'column',
  className,
  children,
}: FormFieldProps) {
  const labelClass = quiet
    ? 'text-sm text-muted-foreground'
    : 'text-sm font-medium text-foreground'
  return (
    <div
      className={cn(
        'flex gap-1.5',
        orientation === 'row' ? 'items-center justify-between' : 'flex-col',
        className,
      )}
    >
      {label ? (
        htmlFor ? (
          <label htmlFor={htmlFor} className={labelClass}>
            {label}
          </label>
        ) : (
          <span className={labelClass}>{label}</span>
        )
      ) : null}
      {children}
      {hint ? (
        <p className="text-xs leading-4 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

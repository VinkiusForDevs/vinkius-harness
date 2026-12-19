import { type ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Surface({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="surface"
      className={cn('rounded-lg border border-border/60 bg-muted/25', className)}
      {...props}
    />
  )
}

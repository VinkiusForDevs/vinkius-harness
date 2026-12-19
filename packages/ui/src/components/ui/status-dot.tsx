import { cn } from '@/lib/utils'
import { TONE, type Tone } from '@/lib/tone'

const SIZE = {
  sm: 'size-1.5',
  md: 'size-2',
} as const

export function StatusDot({
  tone = 'neutral',
  live = false,
  size = 'md',
  className,
  label,
}: {
  tone?: Tone
  live?: boolean
  size?: keyof typeof SIZE
  className?: string
  label?: string
}) {
  return (
    <span
      data-slot="status-dot"
      className={cn('relative inline-flex shrink-0', SIZE[size], className)}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {live ? (
        <span className={cn('absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping', TONE[tone].dot)} />
      ) : null}
      <span className={cn('relative inline-flex size-full rounded-full', TONE[tone].dot)} />
    </span>
  )
}

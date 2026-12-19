import { cn } from '@/lib/utils'

export function CharacterCounter({
  value,
  max,
  className,
}: {
  value: number
  max: number
  className?: string
}) {
  const atLimit = value >= max
  return (
    <span
      className={cn(
        'text-2xs tabular-nums',
        atLimit ? 'font-semibold text-destructive' : 'text-muted-foreground',
        className,
      )}
    >
      {value}/{max}
    </span>
  )
}

import { Globe } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ConnectorGlobe({
  className,
  strokeWidth = 2,
}: {
  className?: string
  strokeWidth?: number
}) {
  return (
    <Globe
      className={cn(
        'transition-transform duration-flair ease-emphasized motion-reduce:transition-none group-hover:rotate-[360deg] hover:rotate-[360deg]',
        className,
      )}
      strokeWidth={strokeWidth}
      aria-hidden
    />
  )
}

import { cn } from '@/lib/utils'

function Skeleton({
  className,
  delay,
  style,
  ...props
}: React.ComponentProps<'div'> & { delay?: number }) {
  return (
    <div
      data-slot="skeleton"
      className={cn('skeleton-shimmer rounded-md bg-muted', className)}
      style={delay != null ? { ...style, animationDelay: `${delay}ms` } : style}
      {...props}
    />
  )
}

export { Skeleton }

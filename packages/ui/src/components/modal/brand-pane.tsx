import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const INK = 'var(--vinkius-brand-foreground)'

export function BrandPane({ children, className, ribbon }: { children: ReactNode; className?: string; ribbon?: ReactNode }) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center gap-6 overflow-hidden p-8 sm:p-10 rounded-t-xl sm:rounded-l-xl sm:rounded-t-none',
        className,
      )}
      style={
        {
          backgroundColor: 'var(--vinkius-brand)',
          color: INK,
          '--ring': '78 100% 5%',
          '--destructive': '78 100% 5%',
        } as CSSProperties
      }
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(90% 60% at 50% 0%, color-mix(in srgb, white 34%, transparent), transparent 72%)' }}
      />
      {ribbon ? (
        <span
          data-ribbon="true"
          className="absolute -left-[38px] top-[58px] z-10 flex h-7 w-[220px] -rotate-45 items-center justify-center whitespace-nowrap bg-vinkius-foreground font-mono text-3xs font-semibold uppercase tracking-[0.12em] text-vinkius shadow-float"
        >
          {ribbon}
        </span>
      ) : null}
      <div className="relative flex w-full flex-col items-center gap-5">{children}</div>
    </div>
  )
}

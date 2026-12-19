import { cn } from '@/lib/utils'


interface DiagramProps {
  className?: string
}

const NEUTRAL = { stroke: 'currentColor', strokeOpacity: 0.35, strokeWidth: 1.5 }
const DOT = 'currentColor'


export function ForkDiagram({ className }: DiagramProps) {
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      <line x1="14" y1="6" x2="14" y2="50" {...NEUTRAL} />
      <circle cx="14" cy="10" r="3" fill={DOT} fillOpacity="0.4" />
      <circle cx="14" cy="28" r="8" stroke="hsl(var(--ring))" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
      <circle cx="14" cy="28" r="3" fill="hsl(var(--ring))" />
      <circle cx="14" cy="46" r="3" fill={DOT} fillOpacity="0.4" />
      <path d="M 22 28 C 70 28, 70 40, 118 40" stroke="hsl(var(--ring))" strokeOpacity="0.7" strokeWidth="1.5" fill="none" />
      <line x1="118" y1="40" x2="206" y2="40" {...NEUTRAL} />
      <circle cx="124" cy="40" r="3" fill="hsl(var(--ring))" fillOpacity="0.8" />
      <circle cx="176" cy="40" r="3" fill={DOT} fillOpacity="0.25" />
      <circle cx="206" cy="40" r="3" stroke="hsl(var(--ring))" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
    </svg>
  )
}


export function HaltDiagram({ className }: DiagramProps) {
  const sessions = [12, 28, 44]
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      { }
      <rect x="6" y="20" width="18" height="16" rx="4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      { }
      {sessions.map((y) => (
        <g key={y}>
          <line x1="24" y1="28" x2="196" y2={y} {...NEUTRAL} />
          <circle cx="150" cy={(28 + y) / 2} r="2.5" fill={DOT} fillOpacity="0.5" />
          { }
          <line x1="192" y1={y - 5} x2="204" y2={y + 5} stroke="hsl(var(--destructive))" strokeOpacity="0.8" strokeWidth="1.5" />
          <line x1="204" y1={y - 5} x2="192" y2={y + 5} stroke="hsl(var(--destructive))" strokeOpacity="0.8" strokeWidth="1.5" />
        </g>
      ))}
      { }
      <circle cx="15" cy="28" r="3" fill="hsl(var(--destructive))" />
    </svg>
  )
}


export function HaltCableDiagram({ className }: DiagramProps) {
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      { }
      <rect x="12" y="18" width="34" height="22" rx="6" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx="29" cy="29" r="3" fill="currentColor" fillOpacity="0.6" />
      { }
      <path d="M 46 29 H 110" stroke="currentColor" strokeOpacity="0.5" strokeWidth="3" />
      <path d="M 122 29 H 200" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" strokeDasharray="4 4" />
      { }
      <line x1="116" y1="10" x2="116" y2="48" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
      <line x1="108" y1="14" x2="124" y2="44" stroke="hsl(var(--destructive))" strokeOpacity="0.9" strokeWidth="2.2" />
      { }
      <g stroke="hsl(var(--destructive))" strokeOpacity="0.8" strokeWidth="1.5">
        <line x1="112" y1="12" x2="108" y2="8" />
        <line x1="120" y1="12" x2="124" y2="8" />
        <line x1="112" y1="46" x2="108" y2="50" />
        <line x1="120" y1="46" x2="124" y2="50" />
      </g>
    </svg>
  )
}


export function CascadeDiagram({ className }: DiagramProps) {
  const items = [12, 28, 44]
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      { }
      <rect x="6" y="20" width="18" height="16" rx="4" stroke="hsl(var(--destructive))" strokeOpacity="0.6" strokeWidth="1.5" />
      {items.map((y, i) => (
        <g key={y}>
          <line x1="24" y1="28" x2="196" y2={y} stroke="hsl(var(--destructive))" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 4" />
          <circle cx="196" cy={y} r={3 - i * 0.5} fill="hsl(var(--destructive))" fillOpacity={0.65 - i * 0.15} />
        </g>
      ))}
    </svg>
  )
}


export function RevertTimeline({ className }: DiagramProps) {
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      <line x1="12" y1="28" x2="128" y2="28" {...NEUTRAL} />
      { }
      <circle cx="12" cy="28" r="3.5" fill="hsl(var(--ring))" />
      { }
      <circle cx="128" cy="28" r="6" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" fill="none" />
      <circle cx="128" cy="28" r="2.5" fill="currentColor" fillOpacity="0.6" />
      { }
      <line x1="136" y1="28" x2="200" y2="28" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 4" />
      <rect x="196" y="22" width="12" height="12" rx="3" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
    </svg>
  )
}


export function KnowledgeDiagram({ className }: DiagramProps) {
  return (
    <svg viewBox="0 0 220 56" className={cn('h-14 w-full', className)} role="img" aria-hidden="true" fill="none">
      { }
      <rect x="4" y="12" width="24" height="32" rx="4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="9" y1="20" x2="23" y2="20" {...NEUTRAL} />
      <line x1="9" y1="26" x2="23" y2="26" {...NEUTRAL} />
      <line x1="9" y1="32" x2="18" y2="32" {...NEUTRAL} />
      { }
      <line x1="28" y1="28" x2="94" y2="28" stroke="hsl(var(--ring))" strokeOpacity="0.7" strokeWidth="1.5" />
      <rect x="94" y="18" width="34" height="20" rx="5" stroke="hsl(var(--ring))" strokeOpacity="0.7" strokeWidth="1.5" />
      <circle cx="103" cy="28" r="3" fill="hsl(var(--ring))" />
      <line x1="110" y1="24" x2="122" y2="24" stroke="hsl(var(--ring))" strokeOpacity="0.5" strokeWidth="1.5" />
      <line x1="110" y1="31" x2="122" y2="31" stroke="hsl(var(--ring))" strokeOpacity="0.5" strokeWidth="1.5" />
      { }
      <line x1="128" y1="28" x2="190" y2="28" {...NEUTRAL} />
      <rect x="190" y="12" width="24" height="32" rx="4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <line x1="196" y1="21" x2="208" y2="21" {...NEUTRAL} />
      <line x1="196" y1="28" x2="208" y2="28" stroke="hsl(var(--ring))" strokeOpacity="0.7" strokeWidth="1.5" />
      <line x1="196" y1="35" x2="208" y2="35" {...NEUTRAL} />
      <path d="M 206 12 v 10 l 3 -2.5 l 3 2.5 v -10 z" fill="hsl(var(--ring))" fillOpacity="0.7" stroke="none" />
    </svg>
  )
}

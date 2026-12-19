import type * as React from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { BrandPane } from './brand-pane'

/**
 * The platform's large modal, drawn as the agent browser's window (the
 * SURFACE_PANEL inset in the main container) and split between the Vinkius
 * brand pane on the left and the work on the right under a SurfaceToolbar
 * that holds its close button. `split` picks the halves: the default 50/50,
 * or 40/60 when the work is the point (the paid door). Below `sm` only the
 * work shows.
 */

/** The window's halves: grow ratios of the two panes (40/60 narrows the brand pane for the paid door). */
const SPLITS = {
  '50-50': { left: 'sm:flex-1', right: 'sm:flex-1' },
  '40-60': { left: 'sm:flex-[2]', right: 'sm:flex-[3]' },
} as const

export type BrandSplit = keyof typeof SPLITS

export function BrandSplitDialog({
  open,
  onOpenChange,
  brand,
  ribbon,
  brandClassName,
  surfaceProps,
  overlay,
  children,
  className,
  staysWithin,
  unclosable,
  split = '50-50',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** A wall: only the driven navigation out of the gate may close it; Escape, focus loss and the scrim never do. */
  unclosable?: boolean
  /** The left half: usually a BrandExplainer. */
  brand: ReactNode
  /** Classes for the brand pane (a control panel reads top-down and scrolls: `justify-start overflow-y-auto`). */
  brandClassName?: string
  /** A corner ribbon on the brand pane (e.g. "Exclusive for subscribers"). */
  ribbon?: ReactNode
  /** Handlers for the whole window (a window that takes dropped files). */
  surfaceProps?: Pick<React.HTMLAttributes<HTMLDivElement>, 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop'>
  /** A layer over the whole window (a drop highlight). */
  overlay?: ReactNode
  children: ReactNode
  /** Classes for the right half. */
  className?: string
  staysWithin?: (fromPath: string, toPath: string) => boolean
  /** The window's halves: 50/50 by default, 40/60 when the work is the point. */
  split?: BrandSplit
}) {
  return (
    <Dialog staysWithin={staysWithin} unclosable={unclosable} open={open} onOpenChange={onOpenChange}>
      <DialogContent size="surface" className="flex flex-row gap-0 overflow-hidden p-0" unclosable={unclosable} {...surfaceProps}>
        <div className={cn('relative hidden min-w-0 sm:flex', SPLITS[split].left)}>
          <BrandPane className={cn('h-full flex-1 rounded-none sm:rounded-none', brandClassName)} ribbon={ribbon}>{brand}</BrandPane>
        </div>
        <div className={cn('relative flex min-h-0 min-w-0 flex-1 flex-col', SPLITS[split].right, className)}>{children}</div>
        {overlay}
      </DialogContent>
    </Dialog>
  )
}

/**
 * What the brand pane says: the window's icon on a glass tile, a kicker, the
 * headline and a short explanation, then optional facts or steps below.
 * `iconSrc` replaces the Lucide icon with an image (the connector's own icon).
 */
export function BrandExplainer({
  icon: Icon,
  iconSrc,
  kicker,
  headline,
  body,
  children,
}: {
  icon: LucideIcon
  iconSrc?: string | null
  kicker: ReactNode
  headline: ReactNode
  body?: ReactNode
  /** Facts or steps under the explanation (BrandFacts, BrandSteps). */
  children?: ReactNode
}) {
  return (
    <>
      <div className="flex size-28 items-center justify-center rounded-xl bg-current/5 shadow-float ring-1 ring-current/10 sm:size-32">
        {iconSrc
          ? <img src={iconSrc} alt="" className="size-16 object-contain sm:size-18" />
          : <Icon className="size-16 text-current sm:size-18" strokeWidth={1.4} aria-hidden="true" />}
      </div>
      <div className="flex w-full max-w-sm flex-col gap-5">
        <div className="flex w-full flex-col gap-1.5 text-center">
          <span className="text-2xs font-semibold text-current/60">{kicker}</span>
          <span className="line-clamp-3 break-words text-lg font-semibold leading-6 tracking-tight text-current sm:text-xl">{headline}</span>
          {body ? <p className="text-sm leading-5 text-current/80">{body}</p> : null}
        </div>
        {children}
      </div>
    </>
  )
}

/** Label and value pairs on the brand pane (the summary box of the schedule editor). */
export function BrandFacts({ facts }: { facts: readonly { label: ReactNode; value: ReactNode }[] }) {
  if (facts.length === 0) return null
  return (
    <dl className="flex w-full flex-col gap-2.5 rounded-lg bg-current/5 p-4 text-left ring-1 ring-current/10">
      {facts.map((fact, index) => (
        <div key={index} className="flex flex-col gap-0.5">
          <dt className="text-2xs font-medium text-current/60">{fact.label}</dt>
          <dd className="text-sm font-semibold leading-tight text-current">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** How it works, in numbered steps, on the brand pane's glass box. */
export function BrandSteps({ steps }: { steps: readonly { title: ReactNode; body: ReactNode }[] }) {
  return (
    <ol className="flex w-full flex-col gap-3 rounded-lg bg-current/5 p-4 text-left ring-1 ring-current/10">
      {steps.map((step, index) => (
        <li key={index} className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-current/10 text-2xs font-semibold tabular-nums text-current" aria-hidden="true">
            {index + 1}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-semibold leading-5 text-current">{step.title}</span>
            <span className="text-xs leading-4 text-current/75">{step.body}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

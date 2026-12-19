import type { ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { ListboxNav } from './use-listbox-nav'


const pickerTriggerClass =
  'max-w-52 gap-1.5 rounded-lg border-0 bg-transparent px-2 text-xs text-muted-foreground shadow-none transition-[color,background-color,box-shadow] duration-fast ease-standard hover:bg-muted/60 hover:text-foreground focus-visible:bg-muted/60 focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 aria-expanded:bg-muted/60 aria-expanded:text-foreground'

interface PickerTriggerProps {
  open: boolean
  disabled?: boolean
  tone?: 'quiet' | 'action'
  icon: ReactNode
  label: string
  ariaLabel: string
  badge?: ReactNode
}

/** How many items a picker trigger has selected, as the round count beside its label (nothing at zero). */
export function PickerCountBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span
      key={count}
      className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-2xs font-semibold leading-none tabular-nums text-primary-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 motion-safe:duration-base motion-safe:ease-emphasized"
    >
      {count}
    </span>
  )
}

export function PickerTrigger({
  open,
  disabled = false,
  tone = 'quiet',
  icon,
  label,
  ariaLabel,
  badge,
}: PickerTriggerProps) {
  return (
    <PopoverTrigger
      render={
        <Button
          type="button"
          variant={tone === 'action' ? 'outline' : 'ghost'}
          size={tone === 'action' ? 'xs' : 'sm'}
          disabled={disabled}
          aria-label={ariaLabel}
          className={tone === 'action' ? 'whitespace-nowrap' : pickerTriggerClass}
        />
      }
    >
      {icon}
      <span className="min-w-0 truncate text-xs">{label}</span>
      {badge}
      {open ? (
        <ChevronUp className="size-3 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <ChevronDown className="size-3 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      )}
    </PopoverTrigger>
  )
}

interface PickerContentProps {
  nav: ListboxNav
  label: string
  align?: 'start' | 'end'
  ariaMultiselectable?: boolean
  footer?: ReactNode
  children: ReactNode
}

export function PickerContent({
  nav,
  label,
  align = 'start',
  ariaMultiselectable,
  footer,
  children,
}: PickerContentProps) {
  return (
    <PopoverContent
      side="top"
      align={align}
      sideOffset={8}
      animated={false}
      className="max-h-(--available-height) w-64 gap-0 overflow-hidden p-1 ring-0"
    >
      { }
      <div className="px-2 py-1.5">
        <p className="text-2xs font-semibold text-muted-foreground">{label}</p>
      </div>
      <div
        ref={nav.registerList}
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto outline-none"
        role="listbox"
        aria-label={label}
        aria-multiselectable={ariaMultiselectable || undefined}
        onKeyDown={nav.handleKeyDown}
      >
        {children}
      </div>
      {footer}
    </PopoverContent>
  )
}

interface PickerFooterRowProps {
  icon: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
}

export function PickerFooterRow({ icon, label, onClick, disabled }: PickerFooterRowProps) {
  return (
    <div className="mt-1 border-t border-border/70 pt-1">
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="flex min-h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-muted-foreground outline-none transition-colors duration-fast ease-standard focus-visible:bg-accent/70 focus-visible:text-accent-foreground hover:bg-accent/70 hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        {icon}
        {label}
      </button>
    </div>
  )
}

interface PickerRowProps {
  optionRef: (element: HTMLButtonElement | null) => void
  highlighted: boolean
  selected: boolean
  disabled?: boolean
  onActivate: () => void
  title: string
  icon?: ReactNode
  description?: string
  selectionAria?: 'pressed' | 'selected'
  ariaLabelHint?: string
}

export function PickerRow({
  optionRef,
  highlighted,
  selected,
  disabled,
  onActivate,
  title,
  icon,
  description,
  selectionAria = 'pressed',
  ariaLabelHint,
}: PickerRowProps) {
  const isOption = selectionAria === 'selected'
  return (
    <button
      type="button"
      ref={optionRef}
      tabIndex={highlighted ? 0 : -1}
      onClick={onActivate}
      disabled={disabled}
      role={isOption ? 'option' : undefined}
      aria-pressed={isOption ? undefined : selected}
      aria-selected={isOption ? selected : undefined}
      aria-label={isOption ? (selected ? undefined : ariaLabelHint) : undefined}
      className={cn(
        'flex min-h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors duration-fast ease-standard disabled:pointer-events-none disabled:opacity-50',
        selected
          ? 'bg-accent text-accent-foreground'
          : highlighted
            ? 'bg-accent/70 text-accent-foreground'
            : 'text-foreground hover:bg-accent/70 hover:text-accent-foreground',
      )}
    >
      {icon ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block truncate font-medium',
            selected ? 'text-accent-foreground' : 'text-foreground',
          )}
        >
          {title}
        </span>
        {description ? (
          <span
            className={cn(
              'block truncate text-xs leading-4',
              selected ? 'text-accent-foreground/70' : 'text-muted-foreground',
            )}
          >
            {description}
          </span>
        ) : null}
      </span>
      {selected ? (
        <Check className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
      ) : null}
    </button>
  )
}

import type { LucideIcon } from 'lucide-react'
import { ChevronDown, Folder, FolderOpen } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { hueFor, type Hue } from '@/lib/hue'
import { ENTER, RISE_PX, SPRING_PILL, SPRING_POP, STAGGER_STEP_MS, transition } from '@/lib/motion'
import { MarqueeText } from './MarqueeText'

export function Sidebar({
  title,
  hideHeader,
  headerAction,
  headerTrailing,
  error,
  footer,
  stickyLed = false,
  children,
}: {
  title: string
  /** The content opens with a sticky block of fixed entries (.sidebar-sticky-surface). */
  stickyLed?: boolean
  hideHeader?: boolean
  headerAction?: { label: string; onClick: () => void; disabled?: boolean }
  headerTrailing?: React.ReactNode
  error?: SidebarError
  /** The footer slot: the hairline action row, or the owner's own block (the workspace outline button). */
  footer?: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; iconClassName?: string } | React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="sidebar-container">
      {!hideHeader ? (
        <div className="sidebar-header group/sidebar-header">
          <span className="sidebar-header-title">{title}</span>
          {headerTrailing}
          {headerAction ? (
            <SidebarHeaderAction
              label={headerAction.label}
              onClick={headerAction.onClick}
              disabled={headerAction.disabled}
            />
          ) : null}
        </div>
      ) : null}
      {error ? <SidebarErrorBanner {...error} /> : null}
      <SidebarStaggerContent className={stickyLed ? 'sidebar-content--sticky-led' : undefined}>{children}</SidebarStaggerContent>
      {footer ? (
        typeof footer === 'object' && 'label' in footer ? (
          <SidebarFooterAction
            icon={footer.icon}
            label={footer.label}
            onClick={footer.onClick}
            disabled={footer.disabled}
            iconClassName={footer.iconClassName}
          />
        ) : (
          footer
        )
      ) : null}
    </div>
  )
}


export function SidebarHeaderAction({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      onClick={onClick}
      disabled={disabled}
      className="h-6 rounded-md !border-0 !shadow-none px-2 text-2xs text-muted-foreground opacity-60 transition-[color,background-color,opacity] duration-fast ease-standard hover:bg-workbench-hover hover:text-foreground group-hover/sidebar-header:opacity-100 focus-visible:opacity-100"
      aria-label={label}
    >
      {label}
    </Button>
  )
}

export interface SidebarError {
  message: string
  dismissLabel?: string
  onDismiss?: () => void
  retryLabel?: string
  onRetry?: () => void
}

export function SidebarErrorBanner(_props: SidebarError) {
  return null
}

/**
 * A sidebar group's header: its label, an optional glyph (a space's folder,
 * a pin) and, when the group folds, the chevron. Without `onToggle` it is a
 * static label (a group that never folds, such as Pinned).
 */
export function SidebarSectionHeader({
  expanded = true,
  label,
  onToggle,
  icon: Icon,
  iconStyle,
  trailing,
}: {
  expanded?: boolean
  label: string
  onToggle?: () => void
  icon?: LucideIcon
  /** A colour the user chose for the group (a space colour). */
  iconStyle?: React.CSSProperties
  trailing?: React.ReactNode
}) {
  const content = (
    <>
      {onToggle ? (
        <ChevronDown className={cn('sidebar-group-chevron', !expanded && '-rotate-90')} strokeWidth={2} aria-hidden />
      ) : null}
      {Icon ? (
        <span className="sidebar-group-glyph" aria-hidden>
          <Icon strokeWidth={1.9} style={iconStyle} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </>
  )
  return onToggle ? (
    <button type="button" onClick={onToggle} aria-expanded={expanded} className="sidebar-group">
      {content}
    </button>
  ) : (
    <div className="sidebar-group">{content}</div>
  )
}

/**
 * A folder row: a Space (in Sessions and in Boards) or a fixed group such as
 * Pinned. The folder itself opens and closes (Folder ⇄ FolderOpen, no
 * chevron); `icon` replaces the folder for a group that never folds. Actions
 * (`SidebarFolderAction`) show under the pointer or keyboard focus.
 */
export function SidebarFolderRow({
  label,
  folderColor,
  expanded = true,
  onToggle,
  toggleLabel,
  icon: Icon,
  actions,
  highlighted = false,
  className,
  ...rest
}: Omit<React.ComponentProps<'div'>, 'children' | 'color'> & {
  label: string
  /** The colour the user gave the Space. */
  folderColor?: string | null
  expanded?: boolean
  onToggle?: () => void
  /** Accessible name of the toggle ("Collapse Space"). */
  toggleLabel?: string
  icon?: LucideIcon
  actions?: React.ReactNode
  /** Keeps the hover state while the row's menu is open or a drag is over it. */
  highlighted?: boolean
}) {
  const FolderIcon = Icon ?? (expanded ? FolderOpen : Folder)
  const glyph = (
    <span className="sidebar-glyph" style={folderColor ? { color: folderColor } : undefined} aria-hidden="true">
      <FolderIcon
        key={Icon ? 'icon' : expanded ? 'open' : 'closed'}
        className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 motion-safe:duration-fast motion-safe:ease-emphasized"
        strokeWidth={1.8}
      />
    </span>
  )
  const name = <MarqueeText text={label} className="flex-1" />
  return (
    <div data-slot="sidebar-folder" data-highlighted={highlighted || undefined} className={cn('sidebar-folder', className)} {...rest}>
      {onToggle ? (
        <button type="button" onClick={onToggle} aria-expanded={expanded} aria-label={toggleLabel} className="sidebar-folder-toggle">
          {glyph}
          {name}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2.5 pr-0.5">
          {glyph}
          {name}
        </div>
      )}
      {actions ? <div className="relative flex shrink-0 items-center gap-0.5">{actions}</div> : null}
    </div>
  )
}

/** One of a folder row's hover actions (new item, knowledge, more). */
export function SidebarFolderAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="sidebar-folder-action">
      {children}
    </button>
  )
}

/** A row's "unsaved changes" mark: a breathing warning dot and its word. */
export function SidebarUnsavedMark({ label }: { label: string }) {
  return (
    <span className="mr-1 flex shrink-0 items-center gap-1.5 text-3xs font-semibold text-warning motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-fast motion-safe:ease-standard">
      <span className="relative flex size-1.5" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-warning motion-safe:animate-ping motion-safe:opacity-60" />
        <span className="relative size-1.5 rounded-full bg-warning" />
      </span>
      {label}
    </span>
  )
}

/** The hairline between sidebar groups. */
export function SidebarDivider() {
  return <div className="sidebar-divider" aria-hidden="true" />
}

const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-2/5'] as const

/** Loading rows in the shape of real rows: a glyph square and a label bar. */
export function SidebarSkeleton({ label, rows = SKELETON_WIDTHS.length }: { label: string; rows?: number }) {
  return (
    <div className="space-y-0.5" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex h-8 items-center gap-2.5 px-1.5">
          <Skeleton className="size-5 rounded-md" delay={index * 80} />
          <Skeleton className={cn('h-3', SKELETON_WIDTHS[index % SKELETON_WIDTHS.length])} delay={index * 80} />
        </div>
      ))}
    </div>
  )
}

/** A sidebar with nothing to list yet: one plain sentence. */
export function SidebarEmpty({ children }: { children: React.ReactNode }) {
  return <p className="sidebar-empty">{children}</p>
}

export function SidebarStaggerContent({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      className={cn('sidebar-content', className)}
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: reduceMotion ? 0 : STAGGER_STEP_MS / 1000 } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function SidebarStaggerItem({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: reduceMotion ? 0 : RISE_PX },
        show: {
          opacity: 1,
          y: 0,
          transition: transition(reduceMotion, ENTER),
        },
      }}
    >
      {children}
    </motion.div>
  )
}

export function SidebarActivePill({ layoutId }: { layoutId: string }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.span
      layoutId={layoutId}
      initial={false}
      transition={transition(reduceMotion, SPRING_PILL)}
      className="sidebar-active-pill"
    />
  )
}

/**
 * A row's 20px leading slot. An icon, else a mark (an avatar, a provider
 * logo), else a monogram on a stable pastel hue, so a list of names lines up
 * with a list of icons.
 */
function SidebarGlyph({ icon: Icon, glyph, label, hueKey, rowHue }: {
  icon?: LucideIcon
  glyph?: React.ReactNode
  label: string
  hueKey?: string
  rowHue?: Hue
}) {
  if (Icon) {
    return (
      <span className="sidebar-glyph" aria-hidden="true">
        <Icon strokeWidth={1.8} />
      </span>
    )
  }
  if (glyph) return <span className="sidebar-glyph" aria-hidden="true">{glyph}</span>
  const initial = label.trim().charAt(0).toUpperCase() || '?'
  return (
    <span className="sidebar-glyph" aria-hidden="true">
      <span className="sidebar-monogram" data-hue={rowHue ? undefined : hueFor(hueKey ?? label)}>{initial}</span>
    </span>
  )
}

export function SidebarNavRow({
  icon,
  glyph,
  hueKey,
  label,
  active,
  onSelect,
  layoutId,
  trailing,
  current = false,
  disabled = false,
  ariaLabel,
  hue,
}: {
  icon?: LucideIcon
  /** A mark in place of an icon (an agent avatar, a provider logo). */
  glyph?: React.ReactNode
  /** Stable key for the monogram's hue when the row has no icon or mark. */
  hueKey?: string
  label: string
  active: boolean
  onSelect?: () => void
  layoutId: string
  trailing?: React.ReactNode
  current?: boolean
  disabled?: boolean
  ariaLabel?: string
  /** Paints the row's glyph in a Vinking hue (a board's own colour, for example). */
  hue?: Hue
}) {
  const ariaProps = {
    ...(current
      ? { 'aria-current': active ? ('page' as const) : undefined }
      : { 'aria-pressed': active }),
    ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
  }
  return (
    <div
      data-slot="sidebar-row"
      data-hue={hue}
      data-active={active || undefined}
      data-disabled={disabled || undefined}
      className="sidebar-row"
    >
      {active ? <SidebarActivePill layoutId={layoutId} /> : null}
      <button
        type="button"
        {...ariaProps}
        data-ga="nav_click"
        onClick={onSelect}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        className={cn('sidebar-row-button', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
      >
        <SidebarGlyph icon={icon} glyph={glyph} label={label} hueKey={hueKey} rowHue={hue} />
        <MarqueeText text={label} className="flex-1" />
      </button>
      {trailing}
    </div>
  )
}

/**
 * The one number pill a sidebar shows: a quiet count, `live` while something
 * runs, `attention` when it waits on the user. It pops when the value changes.
 */
export function SidebarNavCount({ value, tone = 'quiet' }: { value: number | null; tone?: 'quiet' | 'live' | 'attention' }) {
  const reduceMotion = useReducedMotion()
  if (value == null || value <= 0) return null
  return (
    <motion.span
      key={value}
      data-slot="sidebar-count"
      data-tone={tone === 'quiet' ? undefined : tone}
      className="sidebar-count"
      initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={transition(reduceMotion, SPRING_POP)}
    >
      {value}
    </motion.span>
  )
}

function SidebarFooterAction({
  icon: Icon,
  label,
  onClick,
  disabled,
  iconClassName,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
  iconClassName?: string
}) {
  return (
    <div className="shrink-0 border-t border-border/60 pb-2 pl-2 pr-3 pt-2">
      <div className="sidebar-row" data-disabled={disabled || undefined}>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className="sidebar-row-button disabled:pointer-events-none"
        >
          <span className="sidebar-glyph" aria-hidden="true">
            <Icon className={iconClassName} strokeWidth={1.8} />
          </span>
          <span className="truncate">{label}</span>
        </button>
      </div>
    </div>
  )
}

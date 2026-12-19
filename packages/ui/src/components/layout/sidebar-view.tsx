import { useEffect, useId, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Collapse } from '@/components/motion'
import type { Hue } from '@/lib/hue'
import {
  Sidebar,
  SidebarDivider,
  SidebarNavRow,
  SidebarSectionHeader,
  SidebarSkeleton,
  SidebarStaggerItem,
  type SidebarError,
} from './sidebar'
import { useSidebarSection } from './use-sidebar-section'
import { useSidebarSectionsStore } from './sidebar-sections-store'

export interface SidebarNavItem {
  id: string
  label: string
  icon?: LucideIcon
  /** A mark in place of an icon (an agent avatar, a provider logo). */
  glyph?: React.ReactNode
  /** Paints the row's glyph in a Vinking hue. */
  hue?: Hue
  active: boolean
  onSelect?: () => void
  separator?: boolean
  separatorAfter?: boolean
  trailing?: React.ReactNode
  current?: boolean
  disabled?: boolean
  ariaLabel?: string
}

export interface SidebarSection {
  id: string
  label: string
  icon?: LucideIcon
  defaultExpanded?: boolean
  items?: SidebarNavItem[]
  loading?: boolean
}

export interface SidebarViewProps {
  title: string
  hideHeader?: boolean
  scope: string
  sections?: SidebarSection[]
  items?: SidebarNavItem[]
  topItems?: SidebarNavItem[]
  headerAction?: { label: string; onClick: () => void; disabled?: boolean }
  headerTrailing?: React.ReactNode
  error?: SidebarError
  footer?: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; iconClassName?: string }
  /** Above every row (the Settings organization switcher). */
  prelude?: React.ReactNode
  children?: React.ReactNode
}

/** One list of rows: the single renderer for top items, items and section items. */
function SidebarNavList({ items, layoutId }: { items: SidebarNavItem[]; layoutId: string }) {
  return (
    <div className="mt-0.5 space-y-0.5">
      {items.map((item) =>
        item.separator ? (
          <SidebarDivider key={item.id} />
        ) : (
          <div key={item.id}>
            <SidebarNavRow
              icon={item.icon}
              glyph={item.glyph}
              hue={item.hue}
              hueKey={item.id}
              label={item.label}
              active={item.active}
              current={item.current ?? true}
              layoutId={layoutId}
              trailing={item.trailing}
              disabled={item.disabled}
              ariaLabel={item.ariaLabel}
              onSelect={item.onSelect}
            />
            {item.separatorAfter ? <SidebarDivider /> : null}
          </div>
        ),
      )}
    </div>
  )
}

export function SidebarView({
  title,
  hideHeader,
  scope,
  sections,
  items,
  topItems,
  headerAction,
  headerTrailing,
  error,
  footer,
  prelude,
  children,
}: SidebarViewProps) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let mounted = true
    void useSidebarSectionsStore.getState().hydrate().then(() => {
      if (!mounted) return
      setReady(true)
    })
    return () => {
      mounted = false
    }
  }, [])
  const layoutId = useId()
  return (
    <Sidebar
      title={title}
      hideHeader={hideHeader}
      headerAction={headerAction}
      headerTrailing={headerTrailing}
      error={error}
      footer={footer}
    >
      {prelude ? <SidebarStaggerItem className="mb-3">{prelude}</SidebarStaggerItem> : null}
      {topItems?.length ? (
        <SidebarStaggerItem className="mb-1">
          <SidebarNavList items={topItems} layoutId={layoutId} />
        </SidebarStaggerItem>
      ) : null}
      {sections?.length ? (
        <div className="space-y-3">
          {sections.map((section) => (
            <SidebarStaggerItem key={section.id}>
              <SidebarSectionGroup scope={scope} section={section} layoutId={layoutId} ready={ready} />
            </SidebarStaggerItem>
          ))}
        </div>
      ) : null}
      {items?.length ? (
        <SidebarStaggerItem>
          <SidebarNavList items={items} layoutId={layoutId} />
        </SidebarStaggerItem>
      ) : null}
      {children}
    </Sidebar>
  )
}

function SidebarSectionGroup({
  scope,
  section,
  layoutId,
  ready,
}: {
  scope: string
  section: SidebarSection
  layoutId: string
  ready: boolean
}) {
  const group = useSidebarSection(scope, section.id, section.defaultExpanded)

  return (
    <section aria-label={section.label}>
      <SidebarSectionHeader
        expanded={ready && group.expanded}
        label={section.label}
        icon={section.icon}
        onToggle={group.toggle}
      />
      {ready ? (
        <Collapse open={group.expanded}>
          {section.loading && !section.items?.length ? (
            <SidebarSkeleton label={section.label} rows={3} />
          ) : section.items?.length ? (
            <SidebarNavList items={section.items} layoutId={layoutId} />
          ) : null}
        </Collapse>
      ) : null}
    </section>
  )
}

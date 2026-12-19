import type { ReactNode } from 'react'
import { PanelLeft, PanelLeftClose } from 'lucide-react'
import { useTranslation } from '@/core'
import { Separator } from '@/components/ui/separator'
import { usePathname } from '@/navigation'
import { navigate } from '@/navigation/router'
import { cn } from '@/lib/utils'

interface HeaderProps {
  leftSidebarCollapsed: boolean
  leftSidebarTransitioning: boolean
  leftSidebarDisabled?: boolean
  onToggleLeftSidebar: () => void
  userArea?: ReactNode
  /** Trailing edge of the titlebar (window controls, app actions). Rendered after the user area. */
  titlebarTrailing?: ReactNode
}

const titlebarButtonClassName = [
  'app-region-no-drag flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast ease-standard',
  'hover:bg-workbench-hover hover:text-foreground',
  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
  'disabled:pointer-events-none disabled:opacity-50',
].join(' ')

export function HeaderDivider() {
  return (
    <Separator
      orientation="vertical"
      aria-hidden="true"
      className="h-5 w-px bg-border/50 data-vertical:w-px data-vertical:self-stretch"
    />
  )
}

export function Header({
  leftSidebarCollapsed,
  leftSidebarTransitioning,
  leftSidebarDisabled = false,
  onToggleLeftSidebar,
  userArea,
  titlebarTrailing,
}: HeaderProps) {
  const { t } = useTranslation()
  const leftSidebarOpen = !leftSidebarDisabled && !leftSidebarCollapsed
  const leftSidebarLabel = t(leftSidebarOpen ? 'layout.closeSidebar' : 'layout.openLeftSidebar')
  const pathname = usePathname()
  const sessionsActive = pathname === '/' || pathname.startsWith('/sessions')
  const boardsActive = pathname === '/boards' || pathname.startsWith('/boards/')
  const navLinkClassName = (active: boolean) =>
    cn(
      'app-region-no-drag flex h-7 items-center rounded-md px-2.5 text-2sm leading-none tracking-tight transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
      active
        ? 'bg-accent font-medium text-foreground'
        : 'font-normal text-muted-foreground hover:bg-accent hover:text-foreground',
    )
  return (
    <header className="app-region-drag dark titlebar-chrome relative flex h-11 shrink-0 items-center gap-1 border-b border-border/50 bg-workbench-titlebar pl-0 pr-3 text-foreground">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          data-ga="nav_click"
          data-ga-destination="home"
          aria-label={t('layout.appLogo')}
          className="app-region-no-drag flex size-11 shrink-0 cursor-pointer items-center justify-center outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <img
            src={`${import.meta.env.BASE_URL}vinkius-mini.png`}
            alt=""
            className="size-6 object-contain"
          />
        </button>
        <HeaderDivider />
        <button
          type="button"
          onClick={onToggleLeftSidebar}
          data-ga="sidebar_toggle"
          disabled={leftSidebarTransitioning || leftSidebarDisabled}
          className={titlebarButtonClassName}
          aria-controls="primary-sidebar"
          aria-expanded={leftSidebarOpen}
          aria-label={leftSidebarLabel}
          title={leftSidebarLabel}
        >
          {leftSidebarOpen ? (
            <PanelLeftClose className="size-4" strokeWidth={1.75} />
          ) : (
            <PanelLeft className="size-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
      <HeaderDivider />
      <nav className="flex items-center gap-1" aria-label={t('layout.views')}>
        <a
          href="/boards"
          aria-current={boardsActive ? 'page' : undefined}
          data-ga="nav_click"
          data-ga-destination="boards"
          onClick={(event) => {
            event.preventDefault()
            navigate('/boards')
          }}
          className={navLinkClassName(boardsActive)}
        >
          {t('boards.nav')}
        </a>
        <a
          href="/"
          aria-current={sessionsActive ? 'page' : undefined}
          data-ga="nav_click"
          data-ga-destination="sessions"
          onClick={(event) => {
            event.preventDefault()
            navigate('/')
          }}
          className={navLinkClassName(sessionsActive)}
        >
          {t('nav.sessions')}
        </a>
      </nav>
      <div className="app-region-no-drag ml-auto flex items-center gap-2">
        {userArea ? <div className="flex items-center gap-2">{userArea}</div> : null}
        {titlebarTrailing ? <div className="flex items-center gap-0.5">{titlebarTrailing}</div> : null}
      </div>
    </header>
  )
}


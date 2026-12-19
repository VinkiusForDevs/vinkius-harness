import { ChevronLeft, Folder, Plus } from 'lucide-react'
import {
  Button,
  cn,
  formatRelativeTime,
  useNow,
  useTranslation,
} from '@vinkius/ui'
import { DataTable, type DataTableColumn } from '../governance'
import { HISTORY, sessionsOf, type SessionMeta } from '../../mocks/seed'
import { useSessionStore } from './session-store'
import { SessionChat } from './session-chat'

/**
 * The measure a space page's header and body share, so the title, the
 * toolbar and the content start on the same line (sessions list).
 */
const SPACE_PAGE_MEASURE = 'mx-auto w-full max-w-4xl px-6'

/**
 * A space's sessions page: a page header (icon, title, subtitle, actions)
 * and the sessions DataTable, both on the shared measure. The desktop store
 * carries no fork/pin/board data and no webhooks, so the columns mirror
 * title, messages and updated only.
 */
export function SessionView() {
  const { t } = useTranslation()
  const now = useNow()
  const spaces = useSessionStore((state) => state.spaces)
  const sessions = useSessionStore((state) => state.sessions)
  const activeSpaceId = useSessionStore((state) => state.activeSpaceId)
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const selectSpace = useSessionStore((state) => state.selectSpace)
  const selectSession = useSessionStore((state) => state.selectSession)
  const startSession = useSessionStore((state) => state.startSession)

  if (activeSessionId) {
    const session = sessions.find((candidate) => candidate.id === activeSessionId)
    // Keyed so a session switch remounts the conversation state.
    if (session) return <SessionChat key={session.id} session={session} onBack={() => selectSession(null)} />
  }

  const space = activeSpaceId ? spaces.find((candidate) => candidate.id === activeSpaceId) : undefined
  const list = activeSpaceId ? sessionsOf(activeSpaceId) : sessions
  const columns: DataTableColumn<SessionMeta>[] = [
    {
      key: 'title',
      header: t('workspace.sessions.title'),
      render: (session) => (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium underline-offset-4 group-hover:underline">
            {session.title}
          </span>
        </span>
      ),
    },
    {
      key: 'messages',
      header: t('workspace.sessions.messages'),
      align: 'right',
      width: 'w-16',
      cellClass: 'w-16 min-w-16 text-right',
      render: (session) => (
        <span className="tabular-nums text-muted-foreground">
          {HISTORY[session.id]?.length ?? 0}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      header: t('workspace.sessions.updated'),
      align: 'right',
      width: 'w-24',
      hideBelow: 'md',
      render: (session) => (
        <span className="text-muted-foreground">
          {formatRelativeTime(session.createdAt, now)}
        </span>
      ),
    },
  ]
  return (
    <div className="@container h-full overflow-y-auto bg-workbench-editor">
      <header className="sticky top-0 z-20 bg-workbench-editor">
        <div className={cn(SPACE_PAGE_MEASURE, 'pb-4 pt-4')}>
          <button
            type="button"
            onClick={() => selectSpace(null)}
            className="focus-ring -ml-1 mb-3 inline-flex w-fit items-center gap-1 rounded-md px-1 py-0.5 text-sm text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground"
          >
            <ChevronLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
            {t('workspace.spaces.all')}
          </button>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <Folder className="size-10 shrink-0 select-none text-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                  {space?.name || t('workspace.sessions.title')}
                </h1>
                <p className="mt-0.5 truncate text-sm leading-5 text-muted-foreground">
                  {t('workspace.sessions.subtitle')}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                className="shrink-0"
                onClick={() => {
                  if (activeSpaceId) startSession(activeSpaceId)
                }}
              >
                <Plus className="size-3.5" />
                {t('workspace.sessions.create')}
              </Button>
            </div>
          </div>
        </div>
      </header>
      <div className={cn(SPACE_PAGE_MEASURE, 'pb-6 pt-4')}>
        <DataTable
          fixedLayout
          rows={list}
          columns={columns}
          loading={false}
          pagination={null}
          emptyIcon={Plus}
          emptyMessage={t('workspace.sessions.empty')}
          rowClickable
          onRowClick={(session) => selectSession(session.id)}
          rowClass={() => 'relative'}
        />
      </div>
    </div>
  )
}
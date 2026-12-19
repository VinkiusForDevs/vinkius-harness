import { LayersPlus, MessageSquare, Plus } from 'lucide-react'
import { Button, Collapse, Spinner, formatRelativeTime, useNow, useTranslation } from '@vinkius/ui'
import {
  Sidebar,
  SidebarFolderAction,
  SidebarFolderRow,
  SidebarNavRow,
  SidebarStaggerItem,
  useSidebarSection,
} from '@vinkius/ui/layout'
import { resolveSpaceColor } from '../../lib/space-colors'
import type { Space, SessionMeta } from '../../mocks/seed'
import { useSessionStore } from './session-store'

interface SpaceFolderProps {
  space: Space
  sessions: SessionMeta[]
  activeSessionId: string | null
  onSelectSpace: (spaceId: string) => void
  onSelectSession: (sessionId: string) => void
  onCreateSession: (spaceId: string) => void
}

/**
 * One Space in the sidebar: a folder row that folds (Folder ⇄ FolderOpen) over
 * the Space's session rows — glyph, marquee title and the quiet trailing time
 * (a Spinner while the Session is running). Selecting the folder also selects
 * the Space, which desktop needs for the page header and the list filter.
 */
function SpaceFolder({
  space,
  sessions,
  activeSessionId,
  onSelectSpace,
  onSelectSession,
  onCreateSession,
}: SpaceFolderProps) {
  const { t } = useTranslation()
  const now = useNow()
  const expansion = useSidebarSection('spaces', `space:${space.id}`, false)
  const spaceSessions = sessions.filter((session) => session.spaceId === space.id)
  return (
    <section aria-label={space.name}>
      <SidebarFolderRow
        label={space.name}
        folderColor={resolveSpaceColor(space.color)}
        expanded={expansion.expanded}
        onToggle={() => {
          onSelectSpace(space.id)
          expansion.toggle()
        }}
        toggleLabel={expansion.expanded ? t('workspace.space.collapse') : t('workspace.space.expand')}
        actions={
          <SidebarFolderAction
            label={t('workspace.chat.create')}
            onClick={() => onCreateSession(space.id)}
          >
            <Plus strokeWidth={1.8} />
          </SidebarFolderAction>
        }
      />
      <Collapse open={expansion.expanded}>
        <div className="pt-0.5 space-y-0.5">
          {spaceSessions.map((session) => (
            <SidebarNavRow
              key={session.id}
              icon={MessageSquare}
              label={session.title}
              active={activeSessionId === session.id}
              onSelect={() => onSelectSession(session.id)}
              layoutId="workspace-active-chat"
              trailing={
                <span className="relative mr-1 flex size-5 shrink-0 items-center justify-center">
                  {session.status === 'running' ? (
                    <Spinner className="size-3" strokeWidth={1.8} aria-label={t('chat.generating')} />
                  ) : (
                    <span className="flex items-center justify-end whitespace-normal tabular-nums text-2xs leading-none text-muted-foreground/60 sm:whitespace-nowrap">
                      {formatRelativeTime(session.createdAt, now)}
                    </span>
                  )}
                </span>
              }
            />
          ))}
          {spaceSessions.length === 0 ? (
            <SidebarNavRow
              icon={Plus}
              label={t('workspace.chat.create')}
              active={false}
              layoutId={`space-create-${space.id}`}
              onSelect={() => onCreateSession(space.id)}
            />
          ) : null}
        </div>
      </Collapse>
    </section>
  )
}

/**
 * The left sidebar of the Sessions feature: the Workspace header and every
 * Space as a folder over its sessions. The desktop store has no space
 * creation and no search, so the header carries no actions.
 */
export function SessionSidebar() {
  const { t } = useTranslation()
  const spaces = useSessionStore((state) => state.spaces)
  const sessions = useSessionStore((state) => state.sessions)
  const activeSpaceId = useSessionStore((state) => state.activeSpaceId)
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const selectSpace = useSessionStore((state) => state.selectSpace)
  const selectSession = useSessionStore((state) => state.selectSession)
  const startSession = useSessionStore((state) => state.startSession)
  const defaultSpaceId = activeSpaceId ?? spaces[0]?.id ?? null
  return (
    <Sidebar
      title={t('workspace.title')}
      footer={
        /* The workspace's own footer button: the outline block, not the
           hairline row the shared slot defaults to. */
        <div className="shrink-0 px-2 pb-2 pt-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              if (defaultSpaceId) startSession(defaultSpaceId)
            }}
            disabled={spaces.length === 0}
            aria-label={t('workspace.chat.createDefault')}
            className="w-full justify-start bg-card !px-2.5"
          >
            <LayersPlus data-icon="inline-start" />
            <span className="truncate">{t('workspace.chat.createDefault')}</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-1">
        {spaces.map((space) => (
          <SidebarStaggerItem key={space.id}>
            <SpaceFolder
              space={space}
              sessions={sessions}
              activeSessionId={activeSessionId}
              onSelectSpace={selectSpace}
              onSelectSession={selectSession}
              onCreateSession={startSession}
            />
          </SidebarStaggerItem>
        ))}
      </div>
    </Sidebar>
  )
}
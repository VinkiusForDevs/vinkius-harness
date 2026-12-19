/**
 * The boards sidebar: the All-boards anchor, the pinned section, then the
 * boards grouped by Space with folder rows and waiting counts. The desktop
 * transport has no board settings view yet, so the settings row is left out;
 * opening a board flows through the board selection. The dialog door opens
 * through the ui store: the header action and each Space's Plus button open
 * the create dialog directly (the shell has no usage plan to gate on).
 */

import { useEffect, useMemo } from 'react'
import { ChevronsDown, LayoutGrid, Pin, Plus, RotateCw, SquareKanban } from 'lucide-react'
import { Collapse, Sidebar, hueFor, useTranslation } from '@vinkius/ui'
import {
  SidebarEmpty,
  SidebarFolderAction,
  SidebarFolderRow,
  SidebarNavCount,
  SidebarNavRow,
  SidebarSkeleton,
  SidebarStaggerItem,
  useSidebarSection,
} from '@vinkius/ui/layout'
import type { BoardRecord } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { useBoardSelection } from '../store/board-selection'
import { useBoardsUiStore } from '../store/ui-store'
import { resolveSpaceColor } from '../../../lib/space-colors'
import { SPACES } from '../../../mocks/seed'

/** One board row: its hue, its name and the wait count it answers with. */
function BoardRow({ board, active, layoutId }: { board: BoardRecord; active: boolean; layoutId: string }) {
  const { t } = useTranslation()
  const openBoard = useBoardSelection((state) => state.openBoard)
  const waiting = board.counts.waitingForYou
  return (
    <SidebarNavRow
      icon={SquareKanban}
      hue={hueFor(board.key)}
      label={board.name}
      active={active}
      current
      layoutId={layoutId}
      onSelect={() => openBoard(board.id)}
      ariaLabel={waiting > 0 ? t('boards.sidebar.boardWaiting', { name: board.name, count: waiting }) : board.name}
      trailing={<SidebarNavCount value={waiting} tone="attention" />}
    />
  )
}

function SpaceGroup({
  spaceId,
  boards,
  activeBoardId,
}: {
  spaceId: string
  boards: BoardRecord[]
  activeBoardId: string | null
}) {
  const { t } = useTranslation()
  const { expanded, toggle } = useSidebarSection('boards', `space:${spaceId}`, true)
  const openBoardDialog = useBoardsUiStore((state) => state.openBoardDialog)
  const space = SPACES.find((candidate) => candidate.id === spaceId)
  return (
    <section aria-label={space?.name ?? t('boards.sidebar.space')}>
      <SidebarFolderRow
        label={space?.name ?? t('boards.sidebar.space')}
        folderColor={resolveSpaceColor(space?.color)}
        expanded={expanded}
        onToggle={toggle}
        toggleLabel={t(expanded ? 'workspace.space.collapse' : 'workspace.space.expand')}
        actions={
          <SidebarFolderAction label={t('boards.create')} onClick={() => openBoardDialog({ mode: 'create', spaceId })}>
            <Plus strokeWidth={1.8} />
          </SidebarFolderAction>
        }
      />
      <Collapse open={expanded}>
        <div className="pt-0.5 space-y-0.5">
          {boards.map((board) => (
            <BoardRow key={board.id} board={board} active={activeBoardId === board.id} layoutId="boards-active-board" />
          ))}
        </div>
      </Collapse>
    </section>
  )
}

export function BoardsSidebar() {
  const { t } = useTranslation()
  const selectedBoardId = useBoardSelection((state) => state.selectedBoardId)
  const closeBoard = useBoardSelection((state) => state.closeBoard)
  const status = useBoardsStore((state) => state.status)
  const boards = useBoardsStore((state) => state.boards)
  const cursor = useBoardsStore((state) => state.cursor)
  const loadingMore = useBoardsStore((state) => state.loadingMore)
  const load = useBoardsStore((state) => state.load)
  const loadMore = useBoardsStore((state) => state.loadMore)
  const openBoardDialog = useBoardsUiStore((state) => state.openBoardDialog)

  useEffect(() => {
    void load()
  }, [load])

  const pinned = useMemo(() => boards.filter((board) => board.pinned), [boards])
  const groups = useMemo(() => {
    const bySpace = new Map<string, BoardRecord[]>()
    for (const board of boards) {
      const list = bySpace.get(board.spaceId) ?? []
      list.push(board)
      bySpace.set(board.spaceId, list)
    }
    return [...bySpace.entries()].sort(([a], [b]) => {
      const nameOf = (id: string) => SPACES.find((space) => space.id === id)?.name ?? ''
      return nameOf(a).localeCompare(nameOf(b))
    })
  }, [boards])

  return (
    <Sidebar
      title={t('boards.nav')}
      stickyLed
      headerAction={{ label: t('boards.create'), onClick: () => openBoardDialog({ mode: 'create' }) }}
    >
      <div className="sidebar-sticky-surface sticky top-0 z-20 pb-2">
        <section aria-label={t('boards.all.title')} className="sidebar-top-block">
          <SidebarNavRow
            label={t('boards.all.title')}
            icon={LayoutGrid}
            active={selectedBoardId === null}
            current
            layoutId="boards-all"
            onSelect={closeBoard}
          />
        </section>
      </div>
      {status === 'loading' || status === 'idle' ? (
        <SidebarSkeleton label={t('boards.nav')} />
      ) : status === 'error' && boards.length === 0 ? (
        <div className="space-y-1">
          <SidebarEmpty>{t('boards.error.loadBoards')}</SidebarEmpty>
          <SidebarNavRow icon={RotateCw} label={t('workspace.actions.retry')} active={false} layoutId="boards-retry" onSelect={() => void load(true)} />
        </div>
      ) : boards.length === 0 ? (
        <SidebarEmpty>{t('boards.sidebar.empty')}</SidebarEmpty>
      ) : (
        <>
          {pinned.length > 0 ? (
            <SidebarStaggerItem>
              <section className="mb-3" aria-label={t('boards.sidebar.pinned')}>
                <SidebarFolderRow label={t('boards.sidebar.pinned')} icon={Pin} />
                <div className="mt-0.5 space-y-0.5">
                  {pinned.map((board) => (
                    <BoardRow key={`pinned-${board.id}`} board={board} active={selectedBoardId === board.id} layoutId="boards-active-pinned" />
                  ))}
                </div>
              </section>
            </SidebarStaggerItem>
          ) : null}
          <div className="space-y-1" aria-label={t('boards.sidebar.spaces')}>
            {groups.map(([spaceId, spaceBoards]) => (
              <SidebarStaggerItem key={spaceId}>
                <SpaceGroup spaceId={spaceId} boards={spaceBoards} activeBoardId={selectedBoardId} />
              </SidebarStaggerItem>
            ))}
            {cursor ? (
              <SidebarNavRow
                icon={ChevronsDown}
                label={t('boards.loadMore')}
                active={false}
                disabled={loadingMore}
                layoutId="boards-load-more"
                onSelect={() => void loadMore()}
              />
            ) : null}
          </div>
        </>
      )}
    </Sidebar>
  )
}
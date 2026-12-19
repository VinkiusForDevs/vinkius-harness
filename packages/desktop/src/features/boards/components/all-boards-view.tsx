/**
 * All Boards list: the board cards wear their hue, count the three states
 * that ask for the owner and draw the live share as one hairline bar. The
 * desktop transport has no plan gate, pulse summary, pin toggle, keyset page
 * or archive verbs yet, so no create button, pulse, card actions or "Show
 * more" renders; the transport only serves the list, and opening a board
 * flows through the board selection.
 */

import { useEffect, useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Folder, Pin, SquareKanban } from 'lucide-react'
import {
  Alert,
  Button,
  IconChip,
  Skeleton,
  TONE,
  cn,
  hueFor,
  transition,
  ENTER,
  staggerDelay,
  EASE_LOOP,
  useTranslation,
  type TranslationKey,
} from '@vinkius/ui'
import type { BoardRecord } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { useBoardSelection } from '../store/board-selection'
import { BoardKey, RelativeTime } from './parts'
import { SPACES } from '../../../mocks/seed'

function Count({ value, label, tone }: { value: number; label: string; tone: 'hue' | 'warning' | 'neutral' }) {
  const ink = tone === 'hue' ? 'text-hue-ink' : tone === 'warning' ? TONE.warning.text : 'text-foreground'
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className={cn('inline-flex items-center gap-1 text-lg font-semibold leading-none tabular-nums tracking-tight', value > 0 ? ink : 'text-muted-foreground/50')}>
        {tone === 'hue' && value > 0 ? <BreathingDot /> : null}
        {value}
      </span>
      <span className="truncate text-2xs text-muted-foreground">{label}</span>
    </span>
  )
}

/** A dot that breathes slowly (queued, waiting): calm, never a ping. Static with reduced motion. */
function BreathingDot() {
  const reduceMotion = useReducedMotion()
  return (
    <span aria-hidden data-slot="breathing-dot" className="relative inline-flex size-1.5 shrink-0">
      {reduceMotion ? null : (
        <motion.span
          className={cn('absolute inset-0 rounded-full', TONE.accent.dot)}
          initial={{ opacity: 0.5, scale: 1 }}
          animate={{ opacity: [0.5, 0, 0.5], scale: [1, 2.4, 1] }}
          transition={{ duration: 2.4, ease: EASE_LOOP, repeat: Infinity }}
        />
      )}
      <span className={cn('relative inline-flex size-full rounded-full', TONE.accent.dot)} />
    </span>
  )
}

/** Share of the board's live work per state, drawn as one hairline bar. */
function BoardProgress({ counts }: { counts: BoardRecord['counts'] }) {
  const { t } = useTranslation()
  const segments = [
    { key: 'done', value: counts.done, className: TONE.success.dot },
    { key: 'inProgress', value: counts.inProgress, className: 'bg-hue-ink' },
    { key: 'waitingForYou', value: counts.waitingForYou, className: TONE.warning.dot },
    { key: 'todo', value: counts.todo, className: 'bg-hue-mark' },
  ]
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  return (
    <div className="mt-4 flex items-center gap-2.5">
      <div className="flex h-1.5 min-w-0 flex-1 gap-0.5 overflow-hidden rounded-full bg-hue-soft" aria-hidden>
        {total > 0
          ? segments.map((segment) =>
              segment.value > 0 ? (
                <span
                  key={segment.key}
                  className={cn('h-full rounded-full transition-[flex-grow] duration-layout ease-emphasized', segment.className)}
                  style={{ flexGrow: segment.value }}
                />
              ) : null,
            )
          : null}
      </div>
      <span className="shrink-0 text-2xs tabular-nums text-hue-ink">
        {t('boards.all.doneOf', { done: counts.done, total })}
      </span>
    </div>
  )
}

function BoardCard({ board, index }: { board: BoardRecord; index: number }) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const openBoard = useBoardSelection((state) => state.openBoard)
  const open = () => openBoard(board.id)
  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition(reduceMotion, { ...ENTER, delay: staggerDelay(index) })}
      data-hue={hueFor(board.key)}
      data-ga="board_open_click"
      data-ga-board_id={board.id}
      data-ga-board_key={board.key}
      className="group relative flex min-h-40 cursor-pointer flex-col rounded-xl border border-hue-line bg-hue-wash p-4 transition-[border-color,transform] duration-fast ease-standard hover:border-hue-mark focus-within:border-hue-mark motion-safe:hover:-translate-y-px"
      onClick={open}
    >
      <header className="flex items-start gap-3">
        <BoardKey boardKey={board.key} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                open()
              }}
              className="focus-ring rounded-sm outline-none after:absolute after:inset-0"
            >
              {board.name}
            </button>
          </h3>
          {board.description ? (
            <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-muted-foreground">{board.description}</p>
          ) : null}
        </div>
      </header>
      <div className="mt-auto grid grid-cols-3 gap-3 pt-4">
        <Count value={board.counts.inProgress} label={t('boards.column.inProgress')} tone="hue" />
        <Count value={board.counts.waitingForYou} label={t('boards.column.waitingForYou')} tone="warning" />
        <Count value={board.counts.todo} label={t('boards.column.todo')} tone="neutral" />
      </div>
      <BoardProgress counts={board.counts} />
      <footer className="mt-3 flex items-center justify-between border-t border-hue-line pt-2 text-2xs text-muted-foreground">
        {board.pinned ? (
          <span className="inline-flex items-center gap-1"><Pin className="size-3" aria-hidden /> {t('boards.sidebar.pinned')}</span>
        ) : <span />}
        {board.lastActivityAtMs ? (
          <span className="inline-flex items-center gap-1">
            {t('boards.all.lastActivity')} <RelativeTime ms={board.lastActivityAtMs} />
          </span>
        ) : null}
      </footer>
    </motion.article>
  )
}

export function AllBoardsView() {
  const { t } = useTranslation()
  const boards = useBoardsStore((state) => state.boards)
  const status = useBoardsStore((state) => state.status)
  const errorKey = useBoardsStore((state) => state.errorKey)
  const load = useBoardsStore((state) => state.load)

  useEffect(() => {
    void load()
  }, [load])

  /** The name and colour of each board's space, from the shell's seeded spaces. */
  const spaceById = useMemo(
    () => new Map(SPACES.map((space) => [space.id, space] as const)),
    [],
  )

  const groups = useMemo(() => {
    const bySpace = new Map<string, BoardRecord[]>()
    for (const board of boards) bySpace.set(board.spaceId, [...(bySpace.get(board.spaceId) ?? []), board])
    return [...bySpace.entries()].sort(([a], [b]) =>
      (spaceById.get(a)?.name ?? '').localeCompare(spaceById.get(b)?.name ?? ''),
    )
  }, [boards, spaceById])

  let cardIndex = 0
  return (
    <div className="relative h-full bg-workbench-editor">
      <div className="@container h-full overflow-y-auto">
        <header className="sticky top-0 z-20 bg-workbench-editor">
          <div className="mx-auto flex w-full max-w-6xl items-start justify-between gap-4 px-6 pb-4 pt-6">
            <div className="flex items-center gap-3.5">
              <SquareKanban className="size-10 shrink-0 select-none text-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <h1 className="text-lg font-semibold tracking-tight text-foreground">{t('boards.all.title')}</h1>
                <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{t('boards.all.subtitle')}</p>
              </div>
            </div>
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl px-6 pb-10 pt-2">
          {errorKey && status === 'error' ? (
            <Alert className="mb-4 flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">{t(errorKey as TranslationKey)}</p>
              <Button type="button" variant="outline" size="xs" onClick={() => void load(true)}>
                {t('workspace.actions.retry')}
              </Button>
            </Alert>
          ) : null}
          {status === 'loading' || status === 'idle' ? (
            <div className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-40 rounded-xl" delay={index * 80} />
              ))}
            </div>
          ) : boards.length === 0 && status === 'ready' ? (
            <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center">
              <IconChip hue="green" className="size-12 rounded-xl">
                <SquareKanban className="size-6" strokeWidth={1.6} />
              </IconChip>
              <h2 className="text-base font-semibold tracking-tight text-foreground">{t('boards.all.emptyTitle')}</h2>
              <p className="text-sm leading-5 text-muted-foreground">{t('boards.all.emptyBody')}</p>
              <p className="text-2xs text-muted-foreground">{t('boards.all.exampleHint')}</p>
            </div>
          ) : (
            <div className="space-y-8">
              {groups.map(([spaceId, spaceBoards]) => {
                const space = spaceById.get(spaceId)
                const color = space?.color
                return (
                  <section key={spaceId} aria-label={space?.name ?? t('boards.sidebar.space')}>
                    <div className="mb-3 flex items-center gap-2">
                      <Folder className="size-4 text-muted-foreground" strokeWidth={1.8} aria-hidden style={color ? { color } : undefined} />
                      <h2 className="text-sm font-semibold tracking-tight text-foreground">{space?.name ?? t('boards.sidebar.space')}</h2>
                      <span className="text-2xs tabular-nums text-muted-foreground">{spaceBoards.length}</span>
                    </div>
                    <div className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
                      {spaceBoards.map((board) => (
                        <BoardCard key={board.id} board={board} index={cardIndex++} />
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
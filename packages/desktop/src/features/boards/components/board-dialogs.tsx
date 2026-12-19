import { useMemo, useState, type FormEvent } from 'react'
import { Sparkles, SquareKanban } from 'lucide-react'
import {
  BrandExplainer,
  BrandFacts,
  BrandSplitDialog,
  BrandSteps,
  Button,
  ConfirmModal,
  DialogDescription,
  DialogTitle,
  FormField,
  Input,
  SaveButton,
  SegmentedControl,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SURFACE_TITLE,
  SurfaceToolbar,
  Textarea,
  useTranslation,
  type TranslationKey,
} from '@vinkius/ui'
import { SPACES } from '../../../mocks/seed'
import type { BoardRecord } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { useBoardSelection } from '../store/board-selection'
import { useBoardsUiStore } from '../store/ui-store'
import { BOARD_KEY_PATTERN, suggestBoardKey } from '../lib/lifecycle'
import { GoalComposerForm } from './goal-composer'

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

/** The shell's Spaces (the mock seed): the dialog's Space picker reads them. */
const SPACE_OPTIONS = SPACES

/**
 * Create or edit a board in the platform's 50/50 window: the left half explains
 * what the team does with the order, the right half holds the work. Creating
 * offers the two hands (Fase 3, §4.6): the goal, whose composer shapes the
 * board into tasks and starts them, or the form, the board's bare identity.
 * Editing renames the board or updates its description; the key (which
 * prefixes each task identifier) stays.
 */
function BoardDialog() {
  const { t } = useTranslation()
  const state = useBoardsUiStore((s) => s.boardDialog)
  const close = useBoardsUiStore((s) => s.closeBoardDialog)
  const boards = useBoardsStore((s) => s.boards)
  const mutating = useBoardsStore((s) => s.mutating)
  const editing = state?.mode === 'edit' ? boards.find((board) => board.id === state.boardId) ?? null : null
  const creating = state?.mode === 'create'
  const steps = [
    { title: t('boards.dialog.step1Title'), body: t('boards.dialog.step1Body') },
    { title: t('boards.dialog.step2Title'), body: t('boards.dialog.step2Body') },
    { title: t('boards.dialog.step3Title'), body: t('boards.dialog.step3Body') },
    { title: t('boards.dialog.step4Title'), body: t('boards.dialog.step4Body') },
  ]

  return (
    <BrandSplitDialog
      open={state !== null}
      onOpenChange={(open) => { if (!open && !mutating) close() }}
      brand={(
        <BrandExplainer
          icon={SquareKanban}
          kicker={t('boards.dialog.brandKicker')}
          headline={t('boards.dialog.brandHeadline')}
          body={editing ? t('boards.dialog.editDescription') : t('boards.dialog.brandBody')}
        >
          {editing ? (
            // The edit door: the immutable identity of the board, a fact away.
            <BrandFacts
              facts={[
                { label: t('boards.dialog.key'), value: <span className="font-mono">{editing.key}</span> },
                { label: t('boards.dialog.space'), value: SPACE_OPTIONS.find((space) => space.id === editing.spaceId)?.name ?? editing.spaceId },
              ]}
            />
          ) : (
            <BrandSteps steps={steps} />
          )}
        </BrandExplainer>
      )}
    >
      <SurfaceToolbar
        title={(
          <>
            <DialogTitle className={SURFACE_TITLE}>
              {creating ? t('boards.dialog.createTitle') : t('boards.dialog.editTitle')}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {creating ? t('boards.dialog.createDescription') : t('boards.dialog.editDescription')}
            </DialogDescription>
          </>
        )}
        onClose={close}
        closeLabel={t('common.close')}
      />
      {creating ? (
        <CreateBoardPane spaceId={state?.spaceId} onClose={close} />
      ) : (
        // The key remounts the form when the dialog switches board: the fields re-seed
        // on identity change, never while the owner types.
        editing ? <BoardEditForm key={editing.id} board={editing} /> : <div className="min-h-0 flex-1" />
      )}
    </BrandSplitDialog>
  )
}

/**
 * The two hands of the create door: the goal, whose composer Vinkius shapes
 * into the board's tasks, or the form, the board's bare identity. The goal is
 * the lead; the form waits behind the toggle.
 */
function CreateBoardPane({ spaceId, onClose }: { spaceId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const openBoard = useBoardSelection((state) => state.openBoard)
  const [mode, setMode] = useState<'manual' | 'goal'>('goal')
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 justify-center border-b border-border/50 px-6 py-3">
        <SegmentedControl
          role="tablist"
          label={t('boards.dialog.modeLabel')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'manual', label: t('boards.dialog.modeManual'), icon: <SquareKanban strokeWidth={1.8} aria-hidden /> },
            { value: 'goal', label: t('boards.dialog.modeGoal'), icon: <Sparkles strokeWidth={1.8} aria-hidden /> },
          ]}
        />
      </div>
      {mode === 'manual' ? (
        <BoardCreateForm spaceId={spaceId} onClose={onClose} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-5 sm:px-8">
          {/* The composer creates the board and opens it through the board
              selection. */}
          <GoalComposerForm
            spaces={SPACE_OPTIONS}
            initialSpaceId={spaceId}
            onDone={onClose}
            onCreated={(board) => openBoard(board.id)}
            instantExamples
          />
        </div>
      )}
    </div>
  )
}

/** The form hand: the name, the key and the Space the board is born with. */
function BoardCreateForm({ spaceId, onClose }: { spaceId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const create = useBoardsStore((s) => s.create)
  const mutating = useBoardsStore((s) => s.mutating)
  const openBoard = useBoardSelection((state) => state.openBoard)

  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [keyTouched, setKeyTouched] = useState(false)
  const [spaceChoice, setSpaceChoice] = useState(spaceId ?? '')
  const [description, setDescription] = useState('')
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  // The owner's Space, or the one that answers for them. The shell's Space has
  // no default flag; the first seeded Space answers.
  const defaultSpace = SPACE_OPTIONS[0]
  const effectiveSpaceId = spaceChoice || defaultSpace?.id || ''
  const effectiveKey = keyTouched ? key : suggestBoardKey(name)
  const keyValid = BOARD_KEY_PATTERN.test(effectiveKey)
  const selectedSpace = SPACE_OPTIONS.find((space) => space.id === effectiveSpaceId)
  const canSubmit = name.trim().length > 0 && keyValid && effectiveSpaceId !== '' && !mutating

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    setErrorKey(null)
    const saved = await create({ name: name.trim(), key: effectiveKey, spaceId: effectiveSpaceId, description: description.trim() || undefined })
    if (!saved) {
      setErrorKey(useBoardsStore.getState().errorKey ?? 'boards.error.generic')
      return
    }
    onClose()
    // The board opens through its selection store.
    openBoard(saved.id)
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => void submit(event)}>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5 sm:px-8">
        <FormField label={t('boards.dialog.name')} htmlFor="board-name">
          <Input
            id="board-name"
            value={name}
            maxLength={NAME_MAX}
            autoFocus
            onChange={(event) => setName(event.currentTarget.value)}
            placeholder={t('boards.dialog.namePlaceholder')}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <FormField
            label={t('boards.dialog.key')}
            htmlFor="board-key"
            hint={t('boards.dialog.keyHint', { example: `${effectiveKey || 'MKT'}-1` })}
          >
            <Input
              id="board-key"
              value={effectiveKey}
              maxLength={6}
              aria-invalid={!keyValid && effectiveKey !== '' ? true : undefined}
              className="font-mono uppercase tracking-wide"
              onChange={(event) => {
                setKeyTouched(true)
                setKey(event.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
              }}
            />
          </FormField>
          <FormField label={t('boards.dialog.space')}>
            <Select value={effectiveSpaceId} onValueChange={(next) => typeof next === 'string' && setSpaceChoice(next)}>
              <SelectTrigger className="w-full">
                <span className="truncate">{selectedSpace?.name ?? t('boards.dialog.spacePlaceholder')}</span>
              </SelectTrigger>
              <SelectContent>
                {SPACE_OPTIONS.map((space) => (
                  <SelectItem key={space.id} value={space.id}>{space.name}</SelectItem>
                ))}
                {/* The Spaces come from one seed, so there is no next page to
                    load. */}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label={t('boards.dialog.description')} htmlFor="board-description">
          <Textarea
            id="board-description"
            value={description}
            maxLength={DESCRIPTION_MAX}
            rows={3}
            onChange={(event) => setDescription(event.currentTarget.value)}
            placeholder={t('boards.dialog.descriptionPlaceholder')}
          />
        </FormField>
        {errorKey ? <p className="text-xs text-destructive" role="alert">{t(errorKey)}</p> : null}
      </div>
      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border/50 px-6 py-3 sm:px-8">
        <Button type="button" variant="ghost" size="sm" disabled={mutating} onClick={onClose}>
          {t('workspace.actions.cancel')}
        </Button>
        <SaveButton size="sm" loading={mutating} disabled={!canSubmit}>
          {t('boards.create')}
        </SaveButton>
      </footer>
    </form>
  )
}

/** The edit form: the key prefixes each task and stays; the name and the description move. */
function BoardEditForm({ board }: { board: BoardRecord | null }) {
  const { t } = useTranslation()
  const update = useBoardsStore((s) => s.update)
  const close = useBoardsUiStore((s) => s.closeBoardDialog)
  const mutating = useBoardsStore((s) => s.mutating)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  const selectedSpace = useMemo(() => SPACE_OPTIONS.find((space) => space.id === board?.spaceId), [board])
  const [name, setName] = useState(board?.name ?? '')
  const [description, setDescription] = useState(board?.description ?? '')

  const canSubmit = name.trim().length > 0 && !mutating

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!board || !canSubmit) return
    setErrorKey(null)
    const saved = await update(board.id, { name: name.trim(), description: description.trim() })
    if (!saved) {
      setErrorKey(useBoardsStore.getState().errorKey ?? 'boards.error.generic')
      return
    }
    close()
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => void submit(event)}>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5 sm:px-8">
        <FormField label={t('boards.dialog.name')} htmlFor="board-name">
          <Input
            id="board-name"
            value={name}
            maxLength={NAME_MAX}
            autoFocus
            onChange={(event) => setName(event.currentTarget.value)}
            placeholder={t('boards.dialog.namePlaceholder')}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <FormField
            label={t('boards.dialog.key')}
            htmlFor="board-key"
            hint={t('boards.dialog.keyImmutable')}
          >
            <Input id="board-key" value={board?.key ?? ''} disabled className="font-mono uppercase tracking-wide" />
          </FormField>
          <FormField label={t('boards.dialog.space')} hint={t('boards.dialog.spaceImmutable')}>
            <Select value={board?.spaceId ?? ''} onValueChange={() => {}} disabled>
              <SelectTrigger className="w-full">
                <span className="truncate">{selectedSpace?.name ?? t('boards.dialog.spacePlaceholder')}</span>
              </SelectTrigger>
              <SelectContent>
                {SPACE_OPTIONS.map((space) => (
                  <SelectItem key={space.id} value={space.id}>{space.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label={t('boards.dialog.description')} htmlFor="board-description">
          <Textarea
            id="board-description"
            value={description}
            maxLength={DESCRIPTION_MAX}
            rows={3}
            onChange={(event) => setDescription(event.currentTarget.value)}
            placeholder={t('boards.dialog.descriptionPlaceholder')}
          />
        </FormField>
        {errorKey ? <p className="text-xs text-destructive" role="alert">{t(errorKey)}</p> : null}
      </div>
      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border/50 px-6 py-3 sm:px-8">
        <Button type="button" variant="ghost" size="sm" disabled={mutating} onClick={close}>
          {t('workspace.actions.cancel')}
        </Button>
        <SaveButton size="sm" loading={mutating} disabled={!canSubmit}>
          {t('workspace.actions.save')}
        </SaveButton>
      </footer>
    </form>
  )
}

/** Archive a board. Refused while a task is active (409 board_has_active_tasks); its tasks and Sessions stay. */
function ArchiveBoardDialog() {
  const { t } = useTranslation()
  const boardId = useBoardsUiStore((s) => s.archiveBoardId)
  const closeArchive = useBoardsUiStore((s) => s.closeArchive)
  const board = useBoardsStore((s) => s.boards.find((candidate) => candidate.id === boardId) ?? null)
  const archive = useBoardsStore((s) => s.archive)
  const mutating = useBoardsStore((s) => s.mutating)
  const selectedBoardId = useBoardSelection((state) => state.selectedBoardId)
  const closeBoard = useBoardSelection((state) => state.closeBoard)
  // The refusal belongs to the board it was raised on: switching boards drops
  // it without an effect, and closing the dialog clears it (no stale alert).
  const [error, setError] = useState<{ forId: string; key: TranslationKey } | null>(null)
  const close = () => { setError(null); closeArchive() }
  const errorKey = error && boardId !== null && error.forId === boardId ? error.key : null
  return (
    <ConfirmModal
      open={boardId !== null}
      onOpenChange={(open) => { if (!open) close() }}
      destructive
      title={t('boards.archive.title')}
      description={t('boards.archive.description', { name: board?.name ?? '' })}
      context={errorKey ? <p className="text-xs text-destructive" role="alert">{t(errorKey)}</p> : undefined}
      confirmLabel={t('boards.action.archive')}
      cancelLabel={t('workspace.actions.cancel')}
      loading={mutating}
      onConfirm={async () => {
        if (!boardId) return
        const archived = await archive(boardId)
        if (!archived) {
          setError({ forId: boardId, key: useBoardsStore.getState().errorKey ?? 'boards.error.generic' })
          throw new Error('archive-refused')
        }
        // Closes the open board and returns to the All Boards list.
        if (selectedBoardId === archived.id) closeBoard()
      }}
    />
  )
}

/**
 * The boards' dialog host: the create/edit window and the archive confirm, one
 * mount for each screen that opens them (the sidebar, the All Boards list,
 * the board). Mounted at the boards feature root, so it lives with the views.
 */
export function BoardDialogsHost() {
  return (
    <>
      <BoardDialog />
      <ArchiveBoardDialog />
    </>
  )
}
import { useState } from 'react'
import { Lightbulb, Sparkles } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, FormField, Input, SaveButton, Select, SelectContent, SelectItem, SelectTrigger, Textarea, useTranslation, type TranslationKey } from '@vinkius/ui'
import { BOARD_KEY_PATTERN, suggestBoardKey } from '../lib/lifecycle'
import { BOARD_PLAN_LIMITS, type BoardRecord } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { boardPlanActions } from '../store/board-plan-actions'
import { useBoardRunGate } from '../lib/plan-gate'
import { useBoardsPlanDoorStore } from '../store/plan-door-store'

const GOAL_MAX = BOARD_PLAN_LIMITS.goalMax
const NAME_MAX = 80

/** The three example goals: literal keys so `t()` sees them, each fills the field with one click. */
const EXAMPLE_KEYS = [
  'boards.composer.example1',
  'boards.composer.example2',
  'boards.composer.example3',
] as const

/** The first line of a goal, capped, as a starting board name. */
function seedName(goal: string): string {
  const first = goal.trim().split('\n')[0] ?? ''
  return first.slice(0, NAME_MAX).trim()
}

export interface GoalComposerFormProps {
  /** Shapes this board (the in-board composer): no board is created, the goal composes into it. */
  boardId?: string
  /** The Spaces the picker offers: the shell seeds them from its mock seed, default first. */
  spaces: { id: string; name: string; color?: string | null }[]
  /** The board the compose answers with: the shell opens boards through its selection store, not the URL. */
  onCreated?: (board: BoardRecord) => void
  /** What lands after a compose: the new board's key. */
  onDone?: (boardKey: string) => void
  /** The example chips start the work on one click (the landing's one-click template): the board is created and the goal composes into it. */
  instantExamples?: boolean
  /** The Space the owner already picked for the board (the create modal opened from a Space). */
  initialSpaceId?: string
  /** The host tracks the run, so its chrome (the dialog's close) knows when the compose works. */
  onBusyChange?: (busy: boolean) => void
}

/**
 * The goal composer form (Fase 3, §4.6): the owner's natural-language goal is
 * the action. Vinkius shapes it into the board's tasks (create the board, then
 * `compose`), starting them under the owner's trust. The Space defaults (the
 * shell's first seeded Space); three example goals fill the field with one
 * click; a taken key reveals name and key to adjust, so there is no dead end.
 * Composing is a board run, so the run gate rises with it. The single owner of
 * the compose flow: the landing's inline composer, the board's dialog and the
 * create modal all draw from this form.
 */
export function GoalComposerForm({ boardId, spaces, onCreated, onDone, instantExamples = false, initialSpaceId, onBusyChange }: GoalComposerFormProps) {
  const { t } = useTranslation()
  const gate = useBoardRunGate()
  const boards = useBoardsStore((state) => state.boards)
  const create = useBoardsStore((state) => state.create)
  const archive = useBoardsStore((state) => state.archive)
  const mutating = useBoardsStore((state) => state.mutating)

  const target = boardId ? boards.find((board) => board.id === boardId) ?? null : null

  const [goal, setGoal] = useState('')
  const [spaceChoice, setSpaceChoice] = useState<string | null>(initialSpaceId ?? null)
  const [manualName, setManualName] = useState<string | null>(null)
  const [manualKey, setManualKey] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  const setRun = (running: boolean): void => {
    setBusy(running)
    onBusyChange?.(running)
  }

  // The Space is the owner's to pick; until they do, the first seeded Space answers for them.
  const defaultSpace = spaces[0] ?? null
  const spaceId = spaceChoice ?? defaultSpace?.id ?? ''

  const goalText = goal.trim()
  const boardName = (manualName ?? seedName(goalText)).trim()
  const suggestedKey = (manualKey ?? suggestBoardKey(boardName)).toUpperCase()
  const keyValid = BOARD_KEY_PATTERN.test(suggestedKey)
  // A taken key is the owner's to fix: the name and key fields appear once it collides, or once they reach for it.
  const keyTaken = suggestedKey !== '' && boards.some((board) => board.key.toUpperCase() === suggestedKey)
  const adjust = keyTaken || manualKey !== null || manualName !== null
  const selectedSpace = spaces.find((space) => space.id === spaceId)
  // A Free block is the paid door's: the owner composes through the paywall, never through a refusal.
  const freeBlocked = gate.blocked && gate.remedy === 'upgrade'
  const canSubmit = goalText.length >= BOARD_PLAN_LIMITS.goalMin
    && goalText.length <= GOAL_MAX
    && keyValid
    && !keyTaken
    && (target !== null || spaceId !== '')
    && !busy
    && !mutating

  const start = async (text: string, name: string, key: string): Promise<void> => {
    setRun(true)
    setErrorKey(null)
    let board: BoardRecord | null = target
    let created = false
    if (!board) {
      board = await create({ name, key, spaceId, description: undefined })
      if (!board) {
        // The store's errorKey is shell text; the composer shows it as a translation key.
        setErrorKey((useBoardsStore.getState().errorKey ?? 'boards.error.generic') as TranslationKey)
        setRun(false)
        return
      }
      created = true
    }
    const result = await boardPlanActions.compose(board.id, text)
    setRun(false)
    if (!result.ok) {
      // The composer created this board to hold the goal. When the goal will not
      // shape into it, the board is left taskless and its key taken; both block
      // the retry. Roll it back: archive what was made, keep the goal in the
      // field, so the owner can try again from a clean slate. A board the owner
      // already had is never touched.
      if (created) await archive(board.id)
      setErrorKey(result.errorKey)
      return
    }
    onDone?.(board.key)
    // The shell opens boards through its selection store, not the URL.
    onCreated?.(board)
  }

  const submit = async (): Promise<void> => {
    if (!canSubmit) return
    if (gate.blocked) {
      // The block is the door's to answer: a Free owner reaches the paywall, and
      // the engine still refuses (402) what the door was opened for.
      if (gate.remedy === 'upgrade') useBoardsPlanDoorStore.getState().openDoor('board_run')
      return
    }
    await start(goalText, boardName, suggestedKey)
  }

  /**
   * The one-click template (spec §4.1): an example starts the work itself. The
   * example seeds a board name and key as always; when the seeded key collides,
   * the field keeps the goal and the owner adjusts (the same way a typed goal
   * does), never into a dead end.
   */
  const startExample = async (key: TranslationKey): Promise<void> => {
    const text = t(key)
    if (busy || mutating) return
    if (gate.blocked) {
      if (gate.remedy === 'upgrade') useBoardsPlanDoorStore.getState().openDoor('board_run')
      return
    }
    if (text.length < BOARD_PLAN_LIMITS.goalMin || text.length > GOAL_MAX) return
    const name = seedName(text)
    const boardKey = (manualKey ?? suggestBoardKey(name)).toUpperCase()
    const taken = boards.some((board) => board.key.toUpperCase() === boardKey)
    if (!BOARD_KEY_PATTERN.test(boardKey) || taken || (target === null && spaceId === '')) {
      // The one click cannot land as itself: fill the field so the owner finishes it.
      setGoal(text)
      return
    }
    await start(text, name, boardKey)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_KEYS.map((key, index) => (
          <button
            key={key}
            type="button"
            title={instantExamples ? t('boards.composer.exampleStartHint') : undefined}
            onClick={() => (instantExamples ? void startExample(key) : setGoal(t(key)))}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-2.5 py-1 text-2xs text-muted-foreground transition-colors duration-fast ease-standard hover:border-hue-mark hover:text-foreground"
          >
            <Lightbulb className="size-3" aria-hidden />
            {instantExamples ? <Sparkles className="size-3" aria-hidden /> : null}
            {t('boards.composer.example', { n: index + 1 })}
          </button>
        ))}
      </div>
      <Textarea
        value={goal}
        rows={3}
        maxLength={GOAL_MAX}
        aria-label={t('boards.composer.goalLabel')}
        placeholder={t('boards.composer.goalPlaceholder')}
        onChange={(event) => setGoal(event.currentTarget.value)}
      />
      <div className="grid gap-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
        <FormField label={t('boards.composer.key')}>
          <Input
            value={suggestedKey}
            maxLength={6}
            aria-label={t('boards.composer.key')}
            aria-invalid={suggestedKey !== '' && !keyValid ? true : undefined}
            className="font-mono uppercase tracking-wide"
            onChange={(event) => setManualKey(event.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
          />
        </FormField>
        <FormField label={t('boards.composer.space')}>
          <Select value={spaceId} onValueChange={(next) => typeof next === 'string' && setSpaceChoice(next)} disabled={target !== null}>
            <SelectTrigger className="w-full">
              <span className="truncate">{selectedSpace?.name ?? t('boards.composer.spacePlaceholder')}</span>
            </SelectTrigger>
            <SelectContent>
              {spaces.map((space) => (
                <SelectItem key={space.id} value={space.id}>{space.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
      {adjust ? (
        <FormField label={t('boards.composer.name')} htmlFor="composer-name">
          <Input
            id="composer-name"
            value={boardName}
            maxLength={NAME_MAX}
            aria-label={t('boards.composer.name')}
            onChange={(event) => setManualName(event.currentTarget.value)}
          />
        </FormField>
      ) : null}
      {keyTaken ? <p className="text-2xs text-destructive" role="alert">{t('boards.composer.keyTaken')}</p> : null}
      {errorKey ? <p className="text-xs text-destructive" role="alert">{t(errorKey)}</p> : null}
      <div className="flex items-center justify-end gap-2">
        <SaveButton size="sm" loading={busy} disabled={!canSubmit || (gate.blocked && !freeBlocked)} title={gate.blocked && !freeBlocked && gate.messageKey ? t(gate.messageKey) : undefined} onClick={() => void submit()}>
          <Sparkles className="size-3.5" />
          {t('boards.composer.submit')}
        </SaveButton>
      </div>
    </div>
  )
}

export interface GoalComposerProps {
  /** Shapes this board (the in-board composer): no board is created, the goal composes into it. */
  boardId?: string
  /** The Spaces the picker offers: the shell seeds them from its mock seed. */
  spaces: { id: string; name: string; color?: string | null }[]
  /** The board the compose answers with: the shell opens boards through its selection store. */
  onCreated?: (board: BoardRecord) => void
  /** What lands after a compose: the dialog closes on the board's page. */
  onDone?: (boardKey: string) => void
}

/**
 * The goal composer's dialog (a board's header entry): the form carries the
 * compose flow, the dialog only dresses it.
 */
export function GoalComposer({ boardId, spaces, onCreated, onDone }: GoalComposerProps) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onDone?.('') }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4" strokeWidth={1.8} aria-hidden />
            {t('boards.composer.title')}
          </DialogTitle>
          <DialogDescription>{t('boards.composer.description')}</DialogDescription>
        </DialogHeader>
        <GoalComposerForm boardId={boardId} spaces={spaces} onCreated={onCreated} onDone={onDone} onBusyChange={setBusy} />
      </DialogContent>
    </Dialog>
  )
}
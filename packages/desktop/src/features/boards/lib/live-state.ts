import { useSyncExternalStore } from 'react'
import type { TranslateFn, TranslationKey } from '@vinkius/ui'
import type { BoardTaskCard, BoardTaskLive } from '../contracts'

/**
 * What a live task shows (live contract §2, §5): its phase line and its
 * ticking elapsed time. The live run owns each phase; this module only words
 * and times what the API reports.
 */

/** Phases in which Vinkius is actively working (the card's "working" treatment). */
const WORKING_PHASES: ReadonlySet<BoardTaskLive['phase']> = new Set(['planning', 'running', 'verifying', 'cancelling'])

export function isWorkingPhase(phase: BoardTaskLive['phase'] | null | undefined): boolean {
  return phase != null && WORKING_PHASES.has(phase)
}

/**
 * Whether a card shows the "working" treatment: In progress with Vinkius
 * actively on it. Seam: the live transport decides from the live execution
 * alone; while the shell's transport carries no live run, a null `live` falls
 * back to the status (an In progress card reads working).
 */
export function isWorkingCard(card: Pick<BoardTaskCard, 'status' | 'live'>): boolean {
  if (!card.live) return card.status === 'in_progress'
  return card.status === 'in_progress' && isWorkingPhase(card.live.phase)
}

/**
 * The phase line a working card and row read: "Planning…", "Working · 2
 * Sessions", "Verifying the result…", "Cancelling…". Null for the phases
 * other copy covers (a reason chip, a scheduled badge, the Queued chip).
 */
export function livePhaseLabel(t: TranslateFn, live: Pick<BoardTaskLive, 'phase' | 'runningSessions'>): string | null {
  switch (live.phase) {
    case 'planning':
      return t('boards.phase.planning' as TranslationKey)
    case 'running':
      return live.runningSessions === 1
        ? t('boards.live.workingOne' as TranslationKey)
        : live.runningSessions > 1
          ? t('boards.live.workingMany' as TranslationKey, { count: live.runningSessions })
          : t('boards.live.working' as TranslationKey)
    case 'verifying':
      return t('boards.live.verifying' as TranslationKey)
    case 'cancelling':
      return t('boards.phase.cancelling' as TranslationKey)
    default:
      return null
  }
}

const SECOND = 1_000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

/** A live elapsed time in the locale's short units: "12s", "3m 12s", "1h 04m" in English (hours keep two-digit minutes). */
export function formatElapsed(t: TranslateFn, ms: number): string {
  const safe = Math.max(0, Math.floor(ms))
  const seconds = Math.floor((safe % MINUTE) / SECOND)
  if (safe < MINUTE) return t('boards.elapsed.seconds' as TranslationKey, { seconds })
  if (safe < HOUR) return t('boards.elapsed.minutes' as TranslationKey, { minutes: Math.floor(safe / MINUTE), seconds })
  return t('boards.elapsed.hours' as TranslationKey, { hours: Math.floor(safe / HOUR), minutes: String(Math.floor((safe % HOUR) / MINUTE)).padStart(2, '0') })
}

/*
 * One shared one-second clock for each ticking elapsed time on screen. It
 * runs only while something subscribes, so a board without live work never
 * wakes up each second.
 */
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null
let now = Date.now()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (timer === null) {
    now = Date.now()
    timer = setInterval(() => {
      now = Date.now()
      for (const notify of listeners) notify()
    }, SECOND)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }
}

const snapshot = () => now

/** The current time, re-rendering each second while mounted. */
export function useSecondClock(): number {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
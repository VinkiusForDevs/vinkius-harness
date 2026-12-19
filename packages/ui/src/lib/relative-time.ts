import { useSyncExternalStore } from 'react'
import { parseTimestamp } from '@/shared/time/utc-timestamp'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const YEAR = 365 * DAY

export function formatRelativeTime(iso: string, now: number): string {
  const then = parseTimestamp(iso)
  if (Number.isNaN(then)) return ''
  const diff = Math.max(0, now - then)
  if (diff < MINUTE) return 'now'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`
  if (diff < WEEK) return `${Math.floor(diff / DAY)}d`
  if (diff < 30 * DAY) return `${Math.floor(diff / WEEK)}w`
  if (diff < YEAR) return `${Math.floor(diff / (30 * DAY))}mo`
  return `${Math.floor(diff / YEAR)}y`
}

const TICK_MS = 15_000
const listeners = new Set<() => void>()
let intervalId: ReturnType<typeof setInterval> | null = null
let snapshot = Date.now()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (intervalId === null) {
    snapshot = Date.now()
    intervalId = setInterval(() => {
      snapshot = Date.now()
      for (const notify of listeners) notify()
    }, TICK_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && intervalId !== null) {
      clearInterval(intervalId)
      intervalId = null
    }
  }
}

function getSnapshot(): number {
  return snapshot
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

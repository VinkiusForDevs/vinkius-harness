import { intlLocale } from '@vinkius/ui'

/**
 * Board dates in the app's language (never the browser's default locale).
 * `day` is a calendar date (a due date); `when` is a short date with the time
 * (a scheduled start); `full` is the long form tooltips show.
 */
const STYLES: Record<'short' | 'day' | 'when' | 'full', Intl.DateTimeFormatOptions> = {
  short: { month: 'short', day: 'numeric' },
  day: { dateStyle: 'medium' },
  when: { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
  full: { dateStyle: 'medium', timeStyle: 'short' },
}

export function formatBoardDate(ms: number, style: keyof typeof STYLES): string {
  return new Intl.DateTimeFormat(intlLocale(), STYLES[style]).format(new Date(ms))
}

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/**
 * Where a scheduled start stands: `due` once its time passed while the task
 * still waits for the engine, `now` under one minute, otherwise `in` with the
 * time left as a short localized duration ("2h 15m", "3 d 4 h").
 */
export type ScheduleCountdown = { kind: 'due' } | { kind: 'now' } | { kind: 'in'; duration: string }

export function scheduleCountdown(targetMs: number, nowMs: number): ScheduleCountdown {
  const left = targetMs - nowMs
  if (left <= 0) return { kind: 'due' }
  if (left < MINUTE_MS) return { kind: 'now' }
  const days = Math.floor(left / DAY_MS)
  const hours = Math.floor((left % DAY_MS) / HOUR_MS)
  const minutes = Math.floor((left % HOUR_MS) / MINUTE_MS)
  // The two largest units are enough for a glance; the tooltip has the exact time.
  const parts: [number, 'day' | 'hour' | 'minute'][] = days > 0
    ? [[days, 'day'], [hours, 'hour']]
    : hours > 0
      ? [[hours, 'hour'], [minutes, 'minute']]
      : [[minutes, 'minute']]
  const locale = intlLocale()
  const duration = parts
    .filter(([value], index) => index === 0 || value > 0)
    .map(([value, unit]) => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' }).format(value))
    .join(' ')
  return { kind: 'in', duration }
}
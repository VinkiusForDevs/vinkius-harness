/**
 * iCalendar (RFC 5545) export for events shown in an answer, so the user can
 * add them to any calendar app in one file. A date alone becomes an all-day
 * event; a date with "HH:MM" becomes a one-hour event (or runs to `end`) in
 * the user's own timezone (floating time, the way the answer stated it).
 */

export interface IcsEvent {
  /** "YYYY-MM-DD". */
  readonly date: string
  readonly label: string
  /** "HH:MM" (24h) or a phrase starting with it; anything else is all-day. */
  readonly time?: string
  /** Local end, "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM"; a timed event lasts one hour without it. */
  readonly end?: string
  readonly detail?: string
  /** Where it happens (an address or venue). */
  readonly location?: string
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME = /^(\d{1,2}):(\d{2})/
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/

/** TEXT escaping of RFC 5545 §3.3.11. */
function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Lines longer than 75 octets fold onto continuation lines (§3.1). */
function fold(line: string): string {
  const parts: string[] = []
  let rest = line
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74))
    rest = ` ${rest.slice(74)}`
  }
  parts.push(rest)
  return parts.join('\r\n')
}

const pad = (value: number) => String(value).padStart(2, '0')

function compactDate(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`
}

function compactDateTime(date: Date): string {
  return `${compactDate(date)}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00`
}

function stamp(now: Date): string {
  return `${compactDate(now)}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
}

/** A local "YYYY-MM-DD[THH:MM]" as a UTC-framed Date (floating time), and whether it carried a time. */
function localMoment(value: string | undefined): { at: Date; timed: boolean } | null {
  const match = value ? DATE_TIME.exec(value.trim()) : null
  if (!match) return null
  const timed = match[4] !== undefined && Number(match[4]) < 24 && Number(match[5]) < 60
  const at = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), timed ? Number(match[4]) : 0, timed ? Number(match[5]) : 0))
  return Number.isNaN(at.getTime()) ? null : { at, timed }
}

function eventLines(event: IcsEvent, index: number, now: Date): string[] {
  const day = DATE.exec(event.date)
  if (!day) return []
  const start = new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3])))
  const time = event.time ? TIME.exec(event.time.trim()) : null
  const end = localMoment(event.end)
  const timing = time && Number(time[1]) < 24 && Number(time[2]) < 60
    ? (() => {
        const begin = new Date(start.getTime() + Number(time[1]) * 3_600_000 + Number(time[2]) * 60_000)
        const finish = end?.timed && end.at > begin ? end.at : new Date(begin.getTime() + 3_600_000)
        return [`DTSTART:${compactDateTime(begin)}`, `DTEND:${compactDateTime(finish)}`]
      })()
    : (() => {
        // An all-day DTEND is exclusive: the day after the last day.
        const last = end && end.at >= start ? new Date(Date.UTC(end.at.getUTCFullYear(), end.at.getUTCMonth(), end.at.getUTCDate())) : start
        return [`DTSTART;VALUE=DATE:${compactDate(start)}`, `DTEND;VALUE=DATE:${compactDate(new Date(last.getTime() + 86_400_000))}`]
      })()
  return [
    'BEGIN:VEVENT',
    `UID:${stamp(now)}-${index}@vinkius`,
    `DTSTAMP:${stamp(now)}`,
    ...timing,
    `SUMMARY:${escapeText(event.label)}`,
    ...(event.detail ? [`DESCRIPTION:${escapeText(event.detail)}`] : []),
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    'END:VEVENT',
  ]
}

/** One VCALENDAR holding every event with a valid date. */
export function toIcs(events: readonly IcsEvent[], now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vinkius//Answer//EN',
    'CALSCALE:GREGORIAN',
    ...events.flatMap((event, index) => eventLines(event, index, now)),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}

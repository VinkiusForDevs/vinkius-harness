
const KB = 1_024
const MB = 1_048_576
const GB = 1_073_741_824

export function formatBytes(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(1)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`
  if (bytes >= KB) return `${(bytes / KB).toFixed(1)} KB`
  return `${bytes} B`
}


interface DurationParts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function breakdownDuration(totalSeconds: number): DurationParts {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor((seconds % 86_400) / 3_600),
    minutes: Math.floor((seconds % 3_600) / 60),
    seconds: seconds % 60,
  }
}

export function humanDuration(totalSeconds: number): string {
  const { days, hours, minutes, seconds } = breakdownDuration(totalSeconds)
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
  return `${seconds}s`
}

export function clockDuration(totalSeconds: number): string {
  const { days, hours, minutes, seconds } = breakdownDuration(totalSeconds)
  const hhmmss = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  if (days > 0) return `${days}d ${hhmmss}`
  if (hours > 0) return hhmmss
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatLocalDate(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return null
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(time))
}

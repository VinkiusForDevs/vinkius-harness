const SQLITE_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/

export function normalizeUtcTimestamp(value: string): string {
  const normalized = value.trim()
  if (!SQLITE_UTC_TIMESTAMP.test(normalized)) return normalized
  return `${normalized.replace(' ', 'T')}Z`
}

export function parseTimestamp(value: string): number {
  return Date.parse(normalizeUtcTimestamp(value))
}
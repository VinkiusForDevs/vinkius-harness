
import { translate, type TranslationKey } from '@/core/i18n'

export const LATENCY_OK_MS = 15_000
export const LATENCY_SLOW_MS = 30_000

const LATENCY_NOT_AVAILABLE_KEY = 'common.notAvailable'

export type LatencyTone = 'green' | 'amber' | 'red' | 'unknown'

const TONE_TEXT: Record<LatencyTone, string> = {
  green: 'text-success',
  amber: 'text-warning',
  red: 'text-destructive',
  unknown: 'text-muted-foreground',
}

const TONE_BG: Record<LatencyTone, string> = {
  green: 'bg-success/70',
  amber: 'bg-warning/70',
  red: 'bg-destructive/70',
  unknown: 'bg-muted-foreground/70',
}

export function latencyTone(ms: number | null | undefined): LatencyTone {
  if (ms === null || ms === undefined || typeof ms !== 'number' || Number.isNaN(ms)) return 'unknown'
  if (ms < LATENCY_OK_MS) return 'green'
  if (ms < LATENCY_SLOW_MS) return 'amber'
  return 'red'
}

export function latencyColor(ms: number | null | undefined): string {
  return TONE_TEXT[latencyTone(ms)]
}

export function latencyBarClass(ms: number | null | undefined): string {
  return TONE_BG[latencyTone(ms)]
}

export function latencyBarWidth(ms: number | null | undefined): number {
  if (ms === null || ms === undefined || typeof ms !== 'number' || Number.isNaN(ms)) return 0
  return Math.min(Math.round((ms / LATENCY_SLOW_MS) * 100), 100)
}

const TONE_LABEL_KEY: Record<LatencyTone, TranslationKey> = {
  green: 'common.healthHealthy',
  amber: 'common.healthModerate',
  red: 'common.healthSlow',
  unknown: 'common.healthUnknown',
}

export function latencyToneLabel(ms: number | null | undefined): string {
  return translate(TONE_LABEL_KEY[latencyTone(ms)])
}

export function formatLatency(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || typeof ms !== 'number' || Number.isNaN(ms)) {
    return translate(LATENCY_NOT_AVAILABLE_KEY)
  }
  const value = Math.round(ms)
  if (value < 1000) return `${value}ms`
  const secs = Math.floor(value / 1000)
  const rest = value % 1000
  return `${secs}s ${rest}ms`
}

export function overheadMs(
  totalMs: number | null | undefined,
  apiMs: number | null | undefined,
): number | null {
  if (totalMs === null || totalMs === undefined) return null
  if (apiMs === null || apiMs === undefined) return null
  return Math.max(0, totalMs - apiMs)
}

export function latencyTooltip(totalMs: number | null | undefined, apiMs: number | null | undefined): string {
  if (totalMs === null || totalMs === undefined) return ''
  if (apiMs === null || apiMs === undefined) {
    return translate('common.latencyTooltipTotal', { total: formatLatency(totalMs) })
  }
  const overhead = overheadMs(totalMs, apiMs) ?? 0
  return translate('common.latencyTooltipBreakdown', {
    api: formatLatency(apiMs),
    vinkius: formatLatency(overhead),
    total: formatLatency(totalMs),
  })
}

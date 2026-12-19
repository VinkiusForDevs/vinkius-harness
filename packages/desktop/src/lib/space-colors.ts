/**
 * The palette the spaces speak in. A color outside the palette resolves to
 * no color; the header folder and the sidebar dots share this answer.
 */

export interface SpaceColor {
  id: string
  hex: string
}

export const SPACE_COLORS: SpaceColor[] = [
  { id: 'red', hex: '#ef4444' },
  { id: 'orange', hex: '#f97316' },
  { id: 'amber', hex: '#f59e0b' },
  { id: 'yellow', hex: '#eab308' },
  { id: 'lime', hex: '#84cc16' },
  { id: 'green', hex: '#22c55e' },
  { id: 'teal', hex: '#14b8a6' },
  { id: 'sky', hex: '#0ea5e9' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'indigo', hex: '#6366f1' },
  { id: 'violet', hex: '#8b5cf6' },
  { id: 'pink', hex: '#ec4899' },
  { id: 'gray', hex: '#6b7280' },
]

export const DEFAULT_SPACE_COLOR: string | null = null

export function resolveSpaceColor(hex: string | null | undefined): string | null {
  if (!hex) return null
  return SPACE_COLORS.find((candidate) => candidate.hex.toLowerCase() === hex.toLowerCase())?.hex ?? null
}
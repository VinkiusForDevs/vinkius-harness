/**
 * Vinking pastel hues. Six equal hues, none is the
 * default. A surface takes one through the `data-hue` attribute, or a parent
 * with the `hue-cycle` class hands them out to its children in order. The
 * values live in index.css ("Vinking hues"); components read them through the
 * `bg-hue-wash` / `bg-hue-soft` / `text-hue-ink` / `bg-hue-mark` /
 * `border-hue-line` utilities, which fall back to the neutral theme surface.
 *
 * Not to be confused with `Tone` (lib/tone.ts), which carries status meaning
 * (success, warning, danger). A hue carries no meaning; it only gives
 * sections, panels and chips their colour.
 */
export const HUES = ['red', 'blue', 'yellow', 'green', 'purple', 'natural'] as const

export type Hue = (typeof HUES)[number]

/** A stable hue for a key (id, name, slug), so the same item keeps its colour. */
export function hueFor(key: string): Hue {
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) | 0
  return HUES[Math.abs(hash) % HUES.length]
}

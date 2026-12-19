/**
 * Trim the vendored shared design-system index.css for the new ui package:
 *  1. Remove the "Palettes" section ([data-palette=...] blocks).
 *  2. Remove every `.rich-*` recipe (scattered, multi-line aware).
 * Line-based, CSS-flat-safe: a rule is removed when its selector line
 * matches `.rich-` and its block closes on the matching `}` line.
 * Usage: node tools/trim-css.mjs <input> <output>
 */
import { readFileSync, writeFileSync } from 'node:fs'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: node trim-css.mjs <input> <output>')
  process.exit(1)
}

const raw = readFileSync(input, 'utf8')
const eol = raw.includes('\r\n') ? '\r\n' : '\n'
const lines = raw.split(/\r?\n/)
const out = []
let inPalette = false
let inRich = 0

for (let i = 0; i < lines.length; i++) {
  const line = lines[i]
  const trimmed = line.trim()

  // Palette section boundaries (comment header → next top-level comment).
  if (trimmed.startsWith('/* ── Palettes')) {
    inPalette = true
    continue
  }
  if (inPalette && trimmed.startsWith('/* ── A2UI surfaces')) {
    inPalette = false
  }
  if (inPalette) continue

  // Rich recipes.
  if (inRich > 0) {
    const opens = (line.match(/\{/g) || []).length
    const closes = (line.match(/\}/g) || []).length
    inRich += opens - closes
    if (inRich <= 0) inRich = 0
    continue
  }
  if (/^\s*\.[A-Za-z0-9_-]*rich-[A-Za-z0-9_-]*[^:{]*[{,:]/.test(line)) {
    const opens = (line.match(/\{/g) || []).length
    const closes = (line.match(/\}/g) || []).length
    if (opens > closes) {
      inRich = opens - closes
      continue
    }
    // single-line rule (rare): fall through and skip this line
    continue
  }
  out.push(line)
}

writeFileSync(output, out.join(eol), 'utf8')
console.log(`trimmed: ${lines.length} → ${out.length} lines`)
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Mirrors vite.config.ts aliases so tests resolve @vinkius/ui the same way
// the app does (TSX source via workspace link, `@/` owned by @vinkius/ui).
const uiSrc = fileURLToPath(new URL('../ui/src', import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@vinkius\/ui\/(.*)$/, replacement: `${uiSrc}/$1` },
      { find: /^@vinkius\/ui$/, replacement: `${uiSrc}/index.ts` },
    ],
  },
  test: {
    environment: 'jsdom',
    // localStorage requires a real origin; the default about:blank has none.
    environmentOptions: { jsdom: { url: 'http://localhost' } },
    setupFiles: ['./src/tests/setup-storage.ts'],
    include: ['src/tests/**/*.test.{ts,tsx}'],
  },
})
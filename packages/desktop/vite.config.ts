import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `@/` is owned by @vinkius/ui (its sources use it for internal imports);
// desktop sources use relative imports so a single alias rule stays correct.
const uiSrc = fileURLToPath(new URL('../ui/src', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [{ find: /^@\//, replacement: `${uiSrc}/` }],
    dedupe: ['react', 'react-dom'],
  },
  // Tauri serves the production bundle from the webview; assets must resolve relatively.
  base: './',
  server: {
    // 5173-5175 belong to other local projects; the shell dev uses the
    // canonical Tauri port, fixed and strict (fails loudly instead of drifting).
    port: 1420,
    strictPort: true,
  },
})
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
  // Pre-bundle the heavy runtime dependencies once, so cold starts and HMR
  // never re-transform them per import. @vinkius/ui is aliased source, so its
  // dependencies are covered by this list instead of optimizer discovery.
  optimizeDeps: {
    include: ['react', 'react-dom', 'zustand', '@base-ui/react', 'lucide-react', 'motion'],
  },
  server: {
    // 5173-5175 belong to other local projects; the shell dev uses the
    // canonical Tauri port, fixed and strict (fails loudly instead of drifting).
    port: 1420,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        // Split the large runtime vendors into stable chunks: better caching
        // and parallel fetch in the webview instead of one monolithic bundle.
        // Order matters: '@base-ui' contains 'react' in its path, so it is
        // matched before the react bucket.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          // Workspace sources stay with the app chunks; only third-party
          // vendors are split out.
          if (id.includes('node_modules/@vinkius')) return
          if (id.includes('@base-ui')) return 'base-ui'
          if (id.includes('motion')) return 'motion'
          if (id.includes('lucide')) return 'lucide'
          if (id.includes('react')) return 'react'
          return 'vendor'
        },
      },
    },
  },
})
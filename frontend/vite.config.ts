import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
    },
  },
  server: {
    fs: {
      // Allow serving shared/ (outside the Vite root) in dev
      allow: [fileURLToPath(new URL('..', import.meta.url))],
    },
    proxy: {
      // Same-origin cookies in dev; no CORS configuration needed
      '/api': 'http://127.0.0.1:8000',
    },
  },
})

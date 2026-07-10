import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Same-origin cookies in dev; no CORS configuration needed
      '/api': 'http://127.0.0.1:8000',
    },
  },
})

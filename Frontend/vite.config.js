import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative file links, so the page works at "/" and also at "/venkat/".
  base: './',
  server: {
    port: 5173,
    strictPort: true,
    // Any request starting with /api is passed on to the backend.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})

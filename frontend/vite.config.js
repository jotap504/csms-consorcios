import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        v2: path.resolve(import.meta.dirname, 'v2/index.html'),
        v3: path.resolve(import.meta.dirname, 'v3/index.html'),
        v3consorcio: path.resolve(import.meta.dirname, 'v3/consorcio/index.html'),
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
})

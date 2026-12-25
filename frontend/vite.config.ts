/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    // Form tests type every field through the whole app; on slower machines
    // running files in parallel they pass the 5s default.
    testTimeout: 15000,
    exclude: ['e2e/**', 'node_modules/**'],
  },
})

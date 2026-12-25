import { defineConfig } from '@playwright/test'

// Screenshots of every screen, served by the Vite dev server with the API answered from fixtures (visual.spec.ts).
export default defineConfig({
  testDir: '.',
  testMatch: 'visual.spec.ts',
  outputDir: '../.screenshots/test-results',
  reporter: 'line',
  workers: 1,
  use: { baseURL: 'http://localhost:5199', colorScheme: 'light' },
  webServer: {
    command: 'npm run dev -- --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})

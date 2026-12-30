import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: [['list'], ['json', { outputFile: 'results/playwright.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:55173',
    channel: 'chrome',
    actionTimeout: 7000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: '..\\.venv\\Scripts\\python.exe -B server.py',
      url: 'http://127.0.0.1:55031/api/v1/health/',
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: 'node ..\\frontend\\node_modules\\vite\\bin\\vite.js ..\\frontend --config ..\\e2e\\vite.config.mjs',
      url: 'http://127.0.0.1:55173/',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
})

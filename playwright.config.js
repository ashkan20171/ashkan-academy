import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5173', headless: true },
  webServer: {
    command: 'npm run dev:all',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: {
      ...process.env,
      DATABASE_PATH: './data/e2e.sqlite',
      JWT_SECRET: 'e2e-test-secret-at-least-thirty-two-characters-long',
      ADMIN_PASSWORD: 'E2E-Admin-Password-12345',
      APP_ORIGIN: 'http://127.0.0.1:5173',
    },
  },
})

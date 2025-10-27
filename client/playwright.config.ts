import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: '', // usamos el server ya corriendo en dev
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4317' },
  webServer: [
    { command: 'node scripts/serve.js 4317', url: 'http://127.0.0.1:4317', reuseExistingServer: false },
    // The 3D stage harness is source only, so Vite serves it, also while `npm run dev` is running.
    { command: 'npx vite --port 4340 --strictPort --host 127.0.0.1 --bypass-lock', url: 'http://127.0.0.1:4340/tests/harness/stage.html', reuseExistingServer: false },
  ],
})

import { defineConfig, devices } from '@playwright/test';

// WebKit = Safari's engine, with an iPhone-sized screen.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: {
    ...devices['iPhone 13'],
    browserName: 'webkit',
    baseURL: 'http://localhost:4173/',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

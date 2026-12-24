/**
 * Admin E2E (FC-35, FC-39, docs/07): real Next.js against local Supabase and its seed. Runs in
 * CI (`admin-e2e.yml`); locally it needs `supabase start`, which needs Docker (ADR-019).
 * `pnpm e2e:admin` from the root.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  // The flows share the seeded admin and Mailpit's inbox, so they run one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  timeout: 60_000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // CI builds first (a production server, as users get it); locally a running dev server is reused.
    command: CI ? `pnpm start --port ${PORT}` : `pnpm dev --port ${PORT}`,
    url: `http://localhost:${PORT}/sign-in`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});

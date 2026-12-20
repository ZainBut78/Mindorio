import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4173;

/**
 * E2E runs against the STATIC export (apps/web/out), served like Cloudflare Pages would
 * (scripts/serve-out.mjs honours _redirects and _headers). Build first: `pnpm build`.
 *
 * Browser: set PW_CHANNEL=msedge|chrome to use an installed browser, otherwise Playwright's own
 * Chromium is used (`pnpm exec playwright install chromium` once).
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: path.resolve(here, '../../test-results/artifacts'),
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  timeout: 45_000,
  reporter: [
    ['list'],
    ['json', { outputFile: path.resolve(here, '../../test-results/e2e-results.json') }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
    locale: 'en-US',
  },
  webServer: {
    command: 'node scripts/serve-out.mjs',
    cwd: here,
    url: `http://localhost:${PORT}/en/`,
    env: { PORT: String(PORT) },
    reuseExistingServer: true,
    timeout: 30_000,
  },
});

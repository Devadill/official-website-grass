import { randomUUID } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { defineConfig, devices } from '@playwright/test';

const uploadDir = path.join(os.tmpdir(), `website-pmr-e2e-${randomUUID()}`);
process.env.E2E_UPLOAD_DIR = uploadDir;

const databaseUrl = process.env.E2E_DATABASE_URL?.trim();
if (!databaseUrl) throw new Error('E2E_DATABASE_URL wajib diatur untuk tes Playwright.');

const baseURL = 'http://127.0.0.1:3108';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3108',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: databaseUrl,
      APP_URL: baseURL,
      UPLOAD_DIR: uploadDir,
    },
  },
});

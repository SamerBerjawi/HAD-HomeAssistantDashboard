import { defineConfig } from '@playwright/test';

// Smoke tests for the At Home Cards inside a real Home Assistant (tests/ha). Start HA first: see tests/ha/README.md.
export const HA_URL = process.env.HA_URL || 'http://127.0.0.1:8123';

export default defineConfig({
  testDir: 'tests/ha',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  globalSetup: './tests/ha/setup.ts',
  use: { baseURL: HA_URL, storageState: 'test-results/ha-auth.json', viewport: { width: 1440, height: 1000 }, trace: 'retain-on-failure' },
});

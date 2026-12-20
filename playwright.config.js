const { defineConfig } = require('@playwright/test');
const path = require('path');
const authStatePath = process.env.E2E_AUTH_STATE_PATH || path.join(__dirname, 'e2e/.auth/user.json');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: process.env.E2E_START_SERVER === 'true' ? {
    command: 'npm start',
    url: 'http://localhost:3000',
    timeout: 120_000,
    reuseExistingServer: true,
  } : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  projects: [
    { name: 'readonly', testMatch: /.*\.spec\.js/, testIgnore: /.*\.auth\.spec\.js/ },
    {
      name: 'authenticated',
      testMatch: /.*\.auth\.spec\.js/,
      testIgnore: /.*\.mutation\.auth\.spec\.js/,
      dependencies: ['auth-setup'],
      use: { storageState: authStatePath },
    },
    {
      name: 'mutations',
      testMatch: /.*\.(mutation\.auth|flows\.auth)\.spec\.js/,
      dependencies: ['auth-setup'],
      use: { storageState: path.join(__dirname, 'e2e/.auth/user.json') },
    },
    {
      name: 'auth-setup',
      testMatch: /.*\.setup\.js/,
    },
  ],
});

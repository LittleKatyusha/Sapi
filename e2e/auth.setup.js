const fs = require('fs');
const path = require('path');
const { test: setup, expect } = require('@playwright/test');

const statePath = process.env.E2E_AUTH_STATE_PATH || path.join(__dirname, '.auth', 'user.json');

setup('authenticate against staging', async ({ page }) => {
  setup.skip(!process.env.E2E_EMAIL || !process.env.E2E_PASSWORD, 'Set E2E_EMAIL and E2E_PASSWORD for authenticated E2E.');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  await page.goto('/login');
  const identity = page.locator('input[type="email"], input[placeholder*="username" i], input[placeholder*="email" i]').first();
  const password = page.locator('input[type="password"]').first();
  await identity.fill(process.env.E2E_EMAIL);
  await password.fill(process.env.E2E_PASSWORD);
  const submit = page.getByRole('button', { name: /masuk|login/i }).first();
  await expect(submit).toBeVisible();
  await expect.poll(async () => submit.isEnabled(), { timeout: 20_000 }).toBe(true);
  await submit.click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });
  await page.context().storageState({ path: statePath });
});

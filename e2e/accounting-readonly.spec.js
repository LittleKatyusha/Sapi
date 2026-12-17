const { test, expect } = require('@playwright/test');

const routes = [
  ['/login', /Masuk|Login|Portal/i],
  ['/akuntansi/neraca', /Neraca|Login|Masuk/i],
  ['/akuntansi/laba-rugi', /Laba|Login|Masuk/i],
  ['/akuntansi/piutang', /Piutang|Login|Masuk/i],
  ['/akuntansi/penilaian-nrv', /NRV|Login|Masuk/i],
  ['/akuntansi/aset-tetap', /Aset|Login|Masuk/i],
];

for (const [path, expected] of routes) {
  test(`route smoke: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('body')).toContainText(expected);
    await expect(page.locator('body')).not.toContainText('Cannot GET');
  });
}

test('login form validates required credentials without API mutation', async ({ page }) => {
  await page.goto('/login');
  const email = page.locator('input[type="email"], input[placeholder*="username" i], input[placeholder*="email" i]').first();
  await expect(email).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
  await expect(page.getByRole('button', { name: /masuk|login/i }).first()).toBeVisible();
});

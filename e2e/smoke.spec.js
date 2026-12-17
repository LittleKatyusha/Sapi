const { test, expect } = require('@playwright/test');

test('application responds with a usable page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Sapi|Dashboard|Login/i);
  await expect(page.locator('body')).not.toContainText('Cannot GET');
});

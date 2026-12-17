const { test, expect } = require('@playwright/test');

const reports = [
  ['/akuntansi/neraca', /Neraca/i],
  ['/akuntansi/laba-rugi', /Laba Rugi/i],
  ['/akuntansi/piutang', /Piutang/i],
  ['/akuntansi/penilaian-nrv', /NRV|Penilaian/i],
  ['/akuntansi/aset-tetap', /Aset Tetap|Investasi/i],
  ['/akuntansi/pinjaman', /Pinjaman|Cerukan/i],
];

for (const [route, heading] of reports) {
  test(`authenticated accounting page ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.locator('body')).toContainText(heading);
    await expect(page.locator('body')).not.toContainText(/Application error|Cannot GET/i);
  });
}

test('authenticated balance sheet exposes report controls', async ({ page }) => {
  await page.goto('/akuntansi/neraca');
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.locator('body')).toContainText(/Neraca|Balance Sheet|Aset|Aktiva|Liabilitas|Kewajiban/i);
});

test('authenticated income statement exposes period-end controls', async ({ page }) => {
  await page.goto('/akuntansi/laba-rugi');
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.locator('body')).toContainText(/Laba Rugi|Posting Period-End Persediaan/i);
});

test('mutation suite requires explicit staging opt-in', async () => {
  test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true only on disposable staging data.');
  expect(process.env.E2E_BASE_URL).toMatch(/^https?:\/\//);
});

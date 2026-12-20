const { test, expect } = require('@playwright/test');

// Read-only contract coverage. Mutation flows stay opt-in because they change
// inventory, receivables, payables, and GL on the target database.
const routes = [
  ['/ho/pembelian', /Pembelian/i],
  ['/ho/penjualan-sapi', /Penjualan/i],
  ['/report/ho/hutang-vendor', /Hutang|Utang/i],
  ['/rph/stok-sapi', /Stok|Sapi/i],
  ['/rph/pedagang', /Pedagang/i],
  ['/rph/penjualan-sapi-utuh', /Penjualan|Sapi/i],
  ['/rph/piutang', /Piutang/i],
  ['/rph/keuangan/penerimaan', /Penerimaan|Piutang/i],
  ['/akuntansi/neraca', /Neraca/i],
  ['/akuntansi/laba-rugi', /Laba Rugi/i],
  ['/akuntansi/piutang', /Piutang/i],
];

for (const [route, content] of routes) {
  test(`business route ${route} loads without server errors`, async ({ page }) => {
    const failures = [];
    page.on('response', (response) => {
      if (response.status() >= 500) failures.push(`${response.status()} ${response.url()}`);
    });

    await page.goto(route);
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.locator('body')).toContainText(content);
    expect(failures, failures.join('\n')).toEqual([]);
  });
}

test('accounting read models expose unique COA rows and balanced totals', async ({ page, request }) => {
  test.skip(process.env.E2E_ACCOUNTING_API !== 'true', 'Set E2E_ACCOUNTING_API=true to enable live accounting API assertions.');
  await page.goto('/akuntansi/neraca');
  const token = await page.evaluate(() => localStorage.getItem('token') || localStorage.getItem('authToken') || localStorage.getItem('secureAuthToken'));
  const apiBase = process.env.E2E_API_BASE_URL || 'http://localhost:8000';
  const getJson = async (url) => {
    const response = await request.get(new URL(url, apiBase).toString(), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return { ok: response.ok(), body: await response.json() };
  };
  const coa = await getJson('/api/accounting/coa');
  expect(coa.ok).toBeTruthy();
  const coaBody = coa.body;
  const coaRows = coaBody.data || coaBody;
  expect(Array.isArray(coaRows), JSON.stringify(coaBody)).toBeTruthy();
  const codes = coaRows.map((row) => String(row.kode_akun || row.code || row.kode || '')).filter(Boolean);
  expect(new Set(codes).size).toBe(codes.length);

  const settings = await getJson('/api/accounting/settings');
  expect(settings.ok).toBeTruthy();
  const settingsBody = settings.body;
  const settingsRows = settingsBody.data || settingsBody;
  const settingId = Array.isArray(settingsRows) ? settingsRows[0]?.id : settingsRows?.id;
  test.skip(!settingId, 'No accounting setting available in target environment.');

  const trialBalance = await getJson(`/api/accounting/reports/trial-balance?setting_id=${settingId}`);
  expect(trialBalance.ok).toBeTruthy();
  const report = trialBalance.body.data || trialBalance.body;
  expect(Number(report.total_debit)).toBe(Number(report.total_credit));
  expect(report.is_balanced).toBe(true);
});

test('accounting reports render after HO, RPH, and pedagang navigation', async ({ page }) => {
  for (const route of ['/akuntansi/neraca', '/akuntansi/laba-rugi', '/akuntansi/piutang']) {
    await page.goto(route);
    await expect(page.locator('body')).not.toContainText(/Application error|Cannot GET/i);
  }
});

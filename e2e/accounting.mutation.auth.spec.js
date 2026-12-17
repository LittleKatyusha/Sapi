const { test, expect } = require('@playwright/test');

test.beforeEach(async () => {
  test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true only on disposable staging data.');
});

test.setTimeout(120_000);

test.beforeEach(async ({ page }) => {
  if (!test.info().title.includes('customer advance')) return;

  await page.goto('/akuntansi/neraca');
  const getJson = (url) => page.evaluate(async (target) => {
    const response = await fetch(`http://localhost:8000${target}`, { credentials: 'include' });
    return { ok: response.ok, body: await response.json() };
  }, url);
  const settingsResponse = await getJson('/api/accounting/settings');
  expect(settingsResponse.ok).toBeTruthy();
  const settingsBody = settingsResponse.body;
  const setting = Array.isArray(settingsBody.data) ? settingsBody.data[0] : settingsBody.data;
  expect(setting?.id).toBeTruthy();

  const coaResponse = await getJson('/api/accounting/coa');
  expect(coaResponse.ok).toBeTruthy();
  const coaBody = coaResponse.body;
  const account = (coaBody.data || []).find((row) => String(row.kode_akun) === '2170');
  expect(account?.id).toBeTruthy();

  const mappingResponse = await page.evaluate(async (data) => {
    const response = await fetch('http://localhost:8000/api/accounting/mappings', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    return { ok: response.ok, body: await response.text() };
  }, { setting_id: setting.id, kode_mapping: 'CUSTOMER_ADVANCE', coa_id: account.id, is_active: true });
  expect(mappingResponse.ok, mappingResponse.body).toBeTruthy();
});

test('customer advance creates 2170 journal through FE', async ({ page }) => {
  page.on('console', (message) => console.log('browser', message.type(), message.text()));
  page.on('requestfailed', (request) => console.log('request failed', request.url(), request.failure()?.errorText));
  page.on('response', async (response) => {
    if (response.url().includes('customer-advances')) console.log('advance response', response.status(), response.url());
  });
  await page.goto('/rph/keuangan/penerimaan/bayar?type=customer_advance&office_id=1');
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.getByLabel('Nama pelanggan/pedagang')).toBeVisible({ timeout: 90_000 });

  const journalResponse = page.waitForResponse((response) => response.url().includes('/customer-advances') && response.request().method() === 'POST', { timeout: 60_000 });
  await page.getByLabel('Nama pelanggan/pedagang').fill(`E2E Customer ${Date.now()}`);
  await page.getByLabel('Nominal').fill('3000000');
  await page.getByLabel('Metode pembayaran').selectOption('transfer_bca');
  await page.getByRole('button', { name: 'Simpan Uang Muka' }).click();

  const response = await journalResponse;
  if (!response.ok()) console.log('customer advance response', response.status(), await response.text());
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.data).toBeTruthy();
  expect(Number(body.data.amount)).toBe(3000000);
  expect(body.data.journal_id).toBeTruthy();
  await expect(page.getByText('Uang muka pelanggan berhasil dicatat')).toBeVisible();
});

test('period-end posting creates an INVENTORY_PERIOD_END journal', async ({ page }) => {
  await page.goto('/akuntansi/laba-rugi');
  await expect(page).not.toHaveURL(/\/login$/);
  const journalResponse = page.waitForResponse((response) => response.url().includes('/inventory/period-end') && response.request().method() === 'POST');
  const period = new Date().toISOString().slice(0, 7);
  await page.locator('input[type="month"]').fill(period);
  const numbers = page.locator('input[type="number"]');
  await numbers.nth(0).fill('1000000');
  await numbers.nth(1).fill('2500000');
  await numbers.nth(2).fill('1400000');
  await page.getByRole('button', { name: 'Posting Period-End' }).click();
  const response = await journalResponse;
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.data?.tipe_jurnal || body.data?.journal?.tipe_jurnal).toBe('INVENTORY_PERIOD_END');
});

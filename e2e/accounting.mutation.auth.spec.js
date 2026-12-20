const { test, expect } = require('@playwright/test');

test.beforeEach(async () => {
  test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true only on disposable staging data.');
});

test.setTimeout(120_000);

test('customer advance creates 2170 journal through FE', async ({ page }) => {
  await page.goto('/rph/keuangan/penerimaan/bayar?type=customer_advance&office_id=1');
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.getByLabel('Nama pelanggan/pedagang')).toBeVisible({ timeout: 90_000 });

  const mappingCheck = await page.evaluate(async () => {
    const response = await fetch('http://localhost:8000/api/accounting/mappings?setting_id=1', { credentials: 'include' });
    const body = await response.json();
    const mapping = body.data?.mappings?.find((row) => row.kode_mapping === 'CUSTOMER_ADVANCE');
    return { ok: response.ok, code: mapping?.coa?.kode_akun, active: mapping?.is_active };
  });
  expect(mappingCheck).toEqual({ ok: true, code: '2170', active: true });

  const journalResponse = page.waitForResponse((response) => response.url().includes('/customer-advances') && response.request().method() === 'POST', { timeout: 60_000 });
  await page.getByLabel('Nama pelanggan/pedagang').fill(`E2E Customer ${Date.now()}`);
  await page.getByLabel('Nominal').fill('3000000');
  await page.getByLabel('Metode pembayaran').selectOption('transfer_bca');
  await page.getByRole('button', { name: 'Simpan Uang Muka' }).click();

  const response = await journalResponse;
  expect(response.ok(), `Customer advance request failed with ${response.status()}`).toBeTruthy();
  const body = await response.json();
  expect(body.data).toBeTruthy();
  expect(Number(body.data.amount)).toBe(3000000);
  expect(body.data.journal_id).toBeTruthy();
  const journal = await page.evaluate(async (journalId) => {
    const response = await fetch('http://localhost:8000/api/accounting/journals?setting_id=1&status=posted&tipe_jurnal=CUSTOMER_ADVANCE_RECEIPT', { credentials: 'include' });
    const payload = await response.json();
    return { ok: response.ok, row: (payload.data || []).find((item) => Number(item.id) === Number(journalId)) };
  }, body.data.journal_id);
  expect(journal.ok).toBeTruthy();
  expect(Number(journal.row?.total_debit)).toBe(Number(journal.row?.total_credit));
  expect(journal.row?.details.map((line) => String(line.coa?.kode_akun))).toEqual(expect.arrayContaining(['1020', '2170']));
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

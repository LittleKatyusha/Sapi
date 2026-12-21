const { test, expect } = require('@playwright/test');

const API = 'http://localhost:8000';
const HO_ACCOUNTING_SETTING_ID = 1;

test.beforeEach(async () => {
  test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true only on disposable staging data.');
});

test.setTimeout(180_000);

test('HO purchase CRUD posts, edits, and voids the accounting journal', async ({ page }) => {
  const nota = `E2E-CRUD-${Date.now()}`;
  const eartagSupplier = `E2E-EARTAG-${Date.now()}`;
  const note = 'E2E CRUD test';
  const berat = 400;
  const harga = 50_000;
  const dpp = berat * harga;
  const biayaTruck = 1_000_000;
  const biayaLain = 200_000;
  const total = dpp + biayaTruck + biayaLain;

  const newBiayaTruck = 1_500_000;
  const newTotal = dpp + newBiayaTruck + biayaLain;

  await page.goto('/ho/pembelian');
  await expect(page).not.toHaveURL(/\/login$/);
  await page.getByRole('button', { name: /Tambah Pembelian/ }).first().click();
  await expect(page).toHaveURL(/\/ho\/pembelian\/add$/);

  const labelNativeInput = (labelText) =>
    page.locator('label').filter({ hasText: labelText }).first().locator('xpath=following-sibling::input[1]');

  const labelSelectControl = (labelText) =>
    page.locator('label').filter({ hasText: labelText }).first().locator('xpath=following-sibling::*[1]');

  const headerInput = (labelText) => labelNativeInput(labelText);

  const selectByLabel = async (labelText, optionText, { first = false } = {}) => {
    const control = labelSelectControl(labelText);
    const input = control.locator('input[id^="react-select-"]').first();
    await expect(input).toBeEnabled({ timeout: 15_000 });
    await input.click();

    const option = first
      ? page.locator('[role="option"]').first()
      : page.locator('[role="option"]').filter({ hasText: optionText }).first();
    await option.waitFor({ state: 'visible', timeout: 15_000 });
    await option.click();
    await page.waitForTimeout(250);
  };

  const fillByLabel = async (labelText, value) => {
    await headerInput(labelText).fill(value);
  };

  await expect(headerInput('Nomor Nota *')).toBeVisible({ timeout: 60_000 });

  await selectByLabel('Office *', undefined, { first: true });
  await selectByLabel('Tipe Pembelian *', 'SUPPLIER (PERUSAHAAN)');
  await selectByLabel('Supplier *', undefined, { first: true });
  await fillByLabel('Tanggal Masuk *', '2026-12-21');
  await fillByLabel('Nama Sopir *', 'E2E Driver');
  await fillByLabel('Plat Nomor *', 'B E2E 2026');
  await fillByLabel('Biaya Truck (Rp) *', '1.000.000');
  await fillByLabel('Biaya Lain (Rp)', '200.000');
  await selectByLabel('Farm *', undefined, { first: true });
  await selectByLabel('Tipe Pembayaran *', 'KAS');
  await selectByLabel('Syarat Pembelian *', '[001] KAS');
  await page.locator('input[type="date"]').nth(1).fill('2026-12-28');
  await page.getByPlaceholder('Masukkan catatan tambahan (opsional)').fill(note);
  await headerInput('Nomor Nota *').fill(nota);

  await expect(headerInput('Nomor Nota *')).toHaveValue(nota);
  await expect(headerInput('Biaya Truck (Rp) *')).toHaveValue('1.000.000');
  await expect(headerInput('Biaya Lain (Rp)')).toHaveValue('200.000');

  await page.getByRole('button', { name: 'Tambah Detail' }).click();
  await expect(page.locator('.rdt_TableRow')).toHaveCount(1, { timeout: 15_000 });
  const detailRow = page.locator('.rdt_TableRow').last();

  const eartagControl = detailRow.locator('.rdt_TableCell').nth(1).locator('.react-select__control');
  await expect(eartagControl.locator('.react-select__single-value')).toHaveText(/AUTO|T\/N/);

  await detailRow.getByPlaceholder('Input supplier').fill(eartagSupplier);

  await detailRow.locator('.rdt_TableCell').nth(3).locator('.react-select__control').click();
  await page.locator('[role="option"]').first().click();

  await detailRow.locator('.rdt_TableCell').nth(4).locator('.react-select__control').click();
  await page.locator('[role="option"]').filter({ hasText: 'Boning' }).first().click();

  await detailRow.locator('.rdt_TableCell').nth(5).locator('input').fill(String(berat));
  await detailRow.locator('.rdt_TableCell').nth(6).locator('input').fill(String(harga));
  await detailRow.locator('.rdt_TableCell').nth(7).locator('input').fill('0');

  await expect(detailRow.locator('.rdt_TableCell').nth(8)).toContainText('50.000');
  await expect(headerInput('Berat Total (kg)')).toHaveValue('400');
  await expect(headerInput('Harga Total (Rp)')).toHaveValue('21.200.000');
  await expect(headerInput('Total Ternak (ekor)')).toHaveValue('1');

  const storeResponse = page.waitForResponse(
    (response) => response.url().includes('/api/ho/pembelian/store') && response.request().method() === 'POST',
    { timeout: 60_000 }
  );
  await page.getByRole('button', { name: /^Simpan Pembelian$/ }).first().click();
  const store = await storeResponse;
  expect(store.ok(), `Purchase store failed with ${store.status()}: ${await store.text()}`).toBeTruthy();

  const created = (await store.json()).data?.header;
  expect(created?.id, 'Purchase response is missing numeric id').toBeTruthy();
  const purchaseId = Number(created.id);

  await expect(page).toHaveURL(/\/ho\/pembelian$/, { timeout: 30_000 });
  await expect(page.locator('tbody tr').filter({ hasText: nota }).first()).toBeVisible({ timeout: 30_000 });

  const findRow = async (value) => {
    return page.evaluate(async ({ searchValue, apiUrl }) => {
      const params = new URLSearchParams({
        start: '0',
        length: '100',
        draw: '1',
        'search[value]': searchValue,
        'order[0][column]': '0',
        'order[0][dir]': 'desc',
      });
      const response = await fetch(`${apiUrl}/api/ho/pembelian/data?${params.toString()}`, { credentials: 'include' });
      if (!response.ok) throw new Error(`Purchase data failed with ${response.status}: ${await response.text()}`);
      const body = await response.json();
      return (body.data || []).filter((row) => row.nota === searchValue);
    }, { searchValue: value, apiUrl: API });
  };

  const row = (await findRow(nota))[0];
  expect(row, 'Created purchase not found by nota').toBeTruthy();
  expect(Number(row.biaya_total)).toBeCloseTo(total, 2);
  expect(Number(row.biaya_truk)).toBeCloseTo(biayaTruck, 2);

  const fetchJournals = async (refId) => {
    return page.evaluate(async ({ id, apiUrl, settingId }) => {
      const journalsResponse = await fetch(
        `${apiUrl}/api/accounting/journals?setting_id=${settingId}`,
        { credentials: 'include' }
      );
      if (!journalsResponse.ok) throw new Error(`Journal list failed with ${journalsResponse.status}`);
      const journalsBody = await journalsResponse.json();

      return (journalsBody.data || [])
        .filter((journal) => Number(journal.ref_id) === Number(id))
        .map((journal) => ({
          id: Number(journal.id),
          status: journal.status,
          total_debit: Number(journal.total_debit),
          total_credit: Number(journal.total_credit),
          details: (journal.details || []).map((line) => ({
            code: String(line.coa?.kode_akun),
            debit: Number(line.debit),
            credit: Number(line.credit),
          })),
        }));
    }, { id: refId, apiUrl: API, settingId: HO_ACCOUNTING_SETTING_ID });
  };

  const netByCode = (journals) => {
    const net = {};
    for (const journal of journals) {
      for (const line of journal.details) {
        net[line.code] = (net[line.code] || 0) + line.debit - line.credit;
      }
    }
    return net;
  };

  const expectNet = (net, code, expected) => {
    expect(Number(net[code] || 0), `COA ${code} net`).toBeCloseTo(expected, 2);
  };

  const addJournals = await fetchJournals(purchaseId);
  expect(addJournals.length, 'No PURCHASE journal for created purchase').toBeGreaterThan(0);
  for (const journal of addJournals.filter((item) => item.status === 'posted')) {
    expect(journal.total_debit).toBeCloseTo(journal.total_credit, 2);
  }
  const addNet = netByCode(addJournals);
  expectNet(addNet, '1110', dpp + biayaTruck);
  expectNet(addNet, '7900', biayaLain);
  expectNet(addNet, '2110', -total);
  expectNet(addNet, '6210', 0);

  const rowAction = page.locator('tbody tr').filter({ hasText: nota }).first().locator('button[title="Lihat aksi"]');
  await rowAction.click();
  await page.getByRole('menuitem', { name: /Edit Data/ }).click();

  await expect(page).toHaveURL(/\/ho\/pembelian\/edit\//, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: /Edit Pembelian Doka & Sapi/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('input[placeholder="Masukkan nomor nota"]')).toHaveValue(nota, { timeout: 30_000 });

  const truckInput = page.locator('label').filter({ hasText: 'Biaya Truck' }).locator('..').locator('input').first();
  await expect(truckInput).toBeEditable({ timeout: 30_000 });
  await truckInput.fill('1.500.000');

  const updateResponse = page.waitForResponse(
    (response) => response.url().includes('/api/ho/pembelian/update') && response.request().method() === 'POST',
    { timeout: 60_000 }
  );
  await page.getByRole('button', { name: /^Simpan Pembelian$/ }).first().click();
  const update = await updateResponse;
  expect(update.ok(), `Purchase update failed with ${update.status()}: ${await update.text()}`).toBeTruthy();

  await expect(page).toHaveURL(/\/ho\/pembelian$/, { timeout: 30_000 });
  await expect(page.locator('tbody tr').filter({ hasText: nota }).first()).toBeVisible({ timeout: 30_000 });

  const updatedRow = (await findRow(nota))[0];
  expect(updatedRow, 'Updated purchase not found by nota').toBeTruthy();
  expect(Number(updatedRow.biaya_truk)).toBeCloseTo(newBiayaTruck, 2);
  expect(Number(updatedRow.biaya_total)).toBeCloseTo(newTotal, 2);

  const editJournals = await fetchJournals(purchaseId);
  const postedJournals = editJournals.filter((journal) => journal.status === 'posted');
  const latest = postedJournals.sort((a, b) => b.id - a.id)[0];
  expect(latest, 'No posted journal after edit').toBeTruthy();
  expect(latest.total_debit).toBeCloseTo(latest.total_credit, 2);

  const latestNet = netByCode([latest]);
  expectNet(latestNet, '1110', dpp + newBiayaTruck);
  expectNet(latestNet, '7900', biayaLain);
  expectNet(latestNet, '2110', -newTotal);
  expectNet(latestNet, '6210', 0);

  const allEditNet = netByCode(editJournals);
  expectNet(allEditNet, '1110', dpp + newBiayaTruck);
  expectNet(allEditNet, '7900', biayaLain);
  expectNet(allEditNet, '2110', -newTotal);
  expectNet(allEditNet, '6210', 0);

  await page.locator('tbody tr').filter({ hasText: nota }).first().locator('button[title="Lihat aksi"]').click();
  await page.getByRole('menuitem', { name: /^Hapus$/ }).click();

  const dialog = page.locator('div.fixed.inset-0').last();
  await expect(dialog.getByRole('heading', { name: /Konfirmasi Hapus/ })).toBeVisible();
  const deleteResponse = page.waitForResponse(
    (response) => response.url().includes('/api/ho/pembelian/hapus') && response.request().method() === 'POST'
  );
  await dialog.getByRole('button', { name: /^Hapus$/ }).click();
  const deleted = await deleteResponse;
  expect(deleted.ok(), `Purchase delete failed with ${deleted.status()}: ${await deleted.text()}`).toBeTruthy();

  await expect(page.locator('tbody tr').filter({ hasText: nota })).toHaveCount(0, { timeout: 30_000 });

  const deleteJournals = await fetchJournals(purchaseId);
  const deleteNet = netByCode(deleteJournals);
  expectNet(deleteNet, '1110', 0);
  expectNet(deleteNet, '7900', 0);
  expectNet(deleteNet, '2110', 0);
  expectNet(deleteNet, '6210', 0);
  for (const journal of deleteJournals.filter((item) => item.status === 'posted')) {
    expect(journal.total_debit).toBeCloseTo(journal.total_credit, 2);
  }
});

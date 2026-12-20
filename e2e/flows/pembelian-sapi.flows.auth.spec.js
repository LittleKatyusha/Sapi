const { test, expect } = require('@playwright/test');

test.describe('Use case Pembelian Sapi → Utang → Pembayaran', () => {
  test.setTimeout(120_000);
  test.beforeEach(async () => {
    test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true on disposable staging data.');
  });

  test('purchase menu posts a balanced journal to COA 5000 and 2110', async ({ page }) => {
    const nota = `E2E-SAPI-${Date.now()}`;
    await page.goto('/ho/pembelian');
    await expect(page).not.toHaveURL(/\/login$/);
    await page.getByRole('button', { name: /Tambah Pembelian/ }).first().click();
    await expect(page).toHaveURL(/\/ho\/pembelian\/add$/);
    await expect(page.locator('input').first()).toBeVisible({ timeout: 30_000 });
    await page.screenshot({ path: 'test-results/purchase-start.png', fullPage: true });

    // Selects are custom SearchableSelect components; choose the first valid
    // option only after the dropdown is opened, never by guessing IDs.
    const choose = async (text) => {
      const labelText = text.replace('Pilih ', '');
      const control = page.locator('label').filter({ hasText: new RegExp(labelText, 'i') }).locator('..').locator('input').first();
      await control.click();
      await page.locator('[role="option"]').first().click();
    };
    // InventoryScopeGate may expose a readonly assigned office instead of the
    // purchase-form office selector. Wait for the gate, then handle both modes.
    const office = page.locator('label').filter({ hasText: /^Office/ }).locator('..').locator('input').first();
    await expect(office).toBeVisible({ timeout: 60_000 });
    await office.click();
    await page.locator('[role="option"]').first().click();
    await choose('Pilih Tipe Pembelian');
    await choose('Pilih Supplier');
    await choose('Pilih Farm');
    await choose('Pilih Tipe Pembayaran');
    await choose('Pilih syarat pembelian');
    await page.locator('input[placeholder="Masukkan nomor nota"]').fill(nota);
    await page.getByPlaceholder('Masukkan nama supir').fill('E2E Driver');
    await page.getByPlaceholder('B1234XX').fill('B E2E 2026');

    await page.getByRole('button', { name: /Tambah Detail/i }).click();
    await page.locator('.react-select__control').last().click();
    await page.locator('[role="option"]').first().click();
    await page.getByPlaceholder('Input supplier').last().fill(`E2E-EARTAG-${Date.now()}`);
    await page.locator('.react-select__control').nth(-2).click();
    await page.locator('[role="option"]').first().click();
    const purchaseTable = page.locator('.rdt_Table');
    const headers = await purchaseTable.locator('.rdt_TableCol').allTextContents();
    const detailRow = purchaseTable.locator('.rdt_TableRow').filter({ has: page.getByPlaceholder('Input supplier').last() }).last();
    const setColumn = async (name, value) => {
      const index = headers.findIndex((header) => header.includes(name));
      expect(index, `Missing purchase column: ${name}`).toBeGreaterThanOrEqual(0);
      await detailRow.locator('.rdt_TableCell').nth(index).locator('input').fill(value);
    };
    await setColumn('Berat (kg)', '400');
    await setColumn('Harga (Rp Per Kilo)', '50000');
    await page.getByRole('button', { name: /Simpan item/i }).last().click();
    const savedPurchase = page.waitForResponse((response) => response.url().includes('/api/ho/pembelian/store') && response.request().method() === 'POST');
    await page.getByRole('button', { name: /^Simpan Pembelian$/i }).last().click();
    const purchaseResponse = await savedPurchase;
    expect(purchaseResponse.ok(), `Purchase store returned ${purchaseResponse.status()}: ${await purchaseResponse.text()}`).toBeTruthy();
    const purchase = (await purchaseResponse.json()).data?.header;
    expect(purchase?.id).toBeTruthy();

    const journalResult = await page.evaluate(async (purchaseId) => {
      const settingsResponse = await fetch('http://localhost:8000/api/accounting/settings', { credentials: 'include' });
      const settingsBody = await settingsResponse.json();
      const setting = (settingsBody.data || []).find((row) => row.entitas === 'HO' && !row.entitas_id);
      const journalResponse = await fetch(`http://localhost:8000/api/accounting/journals?setting_id=${setting.id}&status=posted&tipe_jurnal=PURCHASE`, { credentials: 'include' });
      const journalBody = await journalResponse.json();
      const journal = (journalBody.data || []).find((row) => Number(row.ref_id) === Number(purchaseId) && row.ref_table === 'tr_pembelian_ho');
      return { settingOk: settingsResponse.ok, journalsOk: journalResponse.ok, journal };
    }, purchase.id);
    expect(journalResult.settingOk && journalResult.journalsOk).toBeTruthy();
    expect(journalResult.journal, 'Purchase has no posted accounting journal').toBeTruthy();
    expect(Number(journalResult.journal.total_debit)).toBeCloseTo(Number(journalResult.journal.total_credit), 2);
    const postedCodes = journalResult.journal.details.map((line) => String(line.coa?.kode_akun));
    expect(postedCodes).toContain('5000');
    expect(postedCodes).toContain('2110');

    await page.goto('/report/ho/hutang-vendor');
    await expect(page.locator('body')).toContainText(/Utang|Hutang|Supplier/i);
    await expect(page.locator('body')).toContainText(/Total Tagihan|Nilai Tagihan|Sisa Hutang/i, { timeout: 60_000 });
  });
});

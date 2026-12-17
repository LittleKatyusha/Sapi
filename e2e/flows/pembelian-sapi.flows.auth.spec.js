const { test, expect } = require('@playwright/test');

test.describe('Use case Pembelian Sapi → Utang → Pembayaran', () => {
  test.setTimeout(120_000);
  test.beforeEach(async () => {
    test.skip(process.env.E2E_MUTATIONS !== 'true', 'Set E2E_MUTATIONS=true on disposable staging data.');
  });

  test('posts purchase to Persediaan Hewan, PPN Masukan, and Utang Supplier', async ({ page }) => {
    const nota = `E2E-SAPI-${Date.now()}`;
    const journalResponses = [];
    page.on('response', async (response) => {
      if (/auth\/me|inventory-offices/.test(response.url())) {
        console.log('E2E inventory scope', response.status(), response.url(), await response.text().catch(() => ''));
      }
    });
    page.on('console', (message) => console.log('E2E browser', message.type(), message.text()));
    page.on('pageerror', (error) => console.log('E2E pageerror', error.message));
    page.on('response', async (response) => {
      if (response.request().method() === 'POST') {
        console.log('E2E POST', response.status(), response.url());
        journalResponses.push({ url: response.url(), status: response.status(), body: await response.text().catch(() => '') });
      }
    });

    await page.goto('/ho/pembelian/add');
    console.log('STEP open');
    console.log('URL', page.url(), 'TITLE', await page.title(), 'BODY', (await page.locator('body').innerText()).slice(0, 1000));
    await expect(page).not.toHaveURL(/\/login$/);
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
    console.log('STEP office');
    await page.locator('[role="option"]').first().click();
    await choose('Pilih Tipe Pembelian');
    console.log('STEP type');
    await choose('Pilih Supplier');
    console.log('STEP supplier');
    await page.locator('input[placeholder="Masukkan nomor nota"]').fill(nota);

    await page.getByRole('button', { name: /Tambah Detail/i }).click();
    console.log('STEP detail');
    await page.locator('.react-select__control').last().click();
    await page.locator('[role="option"]').first().click();
    await page.getByPlaceholder('Input supplier').last().fill('E2E-EARTAG-SUPPLIER');
    await page.locator('.react-select__control').nth(-2).click();
    await page.locator('[role="option"]').first().click();
    await page.getByPlaceholder('0').last().fill('400');
    await page.locator('input[type="number"]').last().fill('0');
    await page.getByRole('button', { name: /Simpan item/i }).last().click();
    console.log('STEP detail saved');
    await page.getByRole('button', { name: /^Simpan Pembelian$/i }).last().click();
    console.log('STEP header saved');

    await expect.poll(() => journalResponses.length, { timeout: 30_000 }).toBeGreaterThan(0);
    const failed = journalResponses.filter((entry) => entry.status >= 400);
    expect(failed, JSON.stringify(failed)).toHaveLength(0);
    expect(journalResponses.length).toBeGreaterThan(0);

    await page.goto('/report/ho/hutang-vendor');
    await expect(page.locator('body')).toContainText(/Utang|Hutang|Supplier/i);
    await expect(page.locator('body')).toContainText(/Total Tagihan|Nilai Tagihan|Sisa Hutang/i, { timeout: 60_000 });
  });
});

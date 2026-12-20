const { test, expect } = require('@playwright/test');

const incomeRows = (report) => [
  ...(report.sales?.gross_lines || []),
  ...(report.sales?.return_lines || []),
  ...(report.sales?.discount_lines || []),
  ...(report.cogs?.components || []),
  ...(report.operating_expenses || []),
  ...(report.other_incomes || []),
  ...(report.non_operating_expenses || []),
  ...(report.tax_expenses || []),
];

test('income statement renders every COA row and its totals reconcile', async ({ page }) => {
  await page.goto('/akuntansi/laba-rugi');
  const reportResponse = page.waitForResponse((response) => response.url().includes('/reports/income-statement'));
  await page.getByRole('button', { name: 'Tampilkan' }).click();
  const response = await reportResponse;
  expect(response.ok()).toBeTruthy();
  const report = (await response.json()).data;
  const rows = incomeRows(report);
  const codes = rows.map((row) => String(row.kode_akun));

  expect(rows.length).toBeGreaterThan(0);
  expect(new Set(codes).size).toBe(codes.length);
  for (const code of codes) {
    await expect(page.locator('table').getByText(code, { exact: true })).toBeVisible();
  }

  const gross = report.sales.gross_lines.reduce((sum, row) => sum + Number(row.amount), 0);
  const returns = Math.abs(report.sales.return_lines.reduce((sum, row) => sum + Number(row.amount), 0));
  const discounts = Math.abs(report.sales.discount_lines.reduce((sum, row) => sum + Number(row.amount), 0));
  expect(Number(report.sales.net_sales)).toBeCloseTo(gross - returns - discounts, 2);
  expect(Number(report.gross_profit)).toBeCloseTo(Number(report.sales.net_sales) - Number(report.cogs.total), 2);
});

test('balance sheet displays all account groups and balances', async ({ page }) => {
  await page.goto('/akuntansi/neraca');
  const reportResponse = page.waitForResponse((response) => response.url().includes('/reports/balance-sheet'));
  await page.getByRole('button', { name: 'Tampilkan' }).click();
  const response = await reportResponse;
  expect(response.ok()).toBeTruthy();
  const report = (await response.json()).data;
  expect(report.is_balanced).toBe(true);
  expect(Number(report.total_asset)).toBeCloseTo(Number(report.total_liability_equity), 2);

  const lines = Object.values(report.fixed_lines).flat();
  const accounts = lines.flatMap((line) => line.rows || []);
  const ids = accounts.map((row) => String(row.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(accounts.length).toBeGreaterThan(0);
  for (const line of lines) {
    const displayLabel = line.label === 'Piutang Dagang' && line.rows?.some((row) => String(row.kode_akun) === '1210')
      ? 'Piutang RPH (Intercompany)'
      : line.label;
    await expect(page.getByText(displayLabel, { exact: true })).toBeVisible();
    const accountTotal = (line.rows || []).reduce((sum, row) => sum + Number(row.amount), 0);
    if (line.rows?.length && line.label !== 'Laba Periode Berjalan') {
      expect(Number(line.amount)).toBeCloseTo(accountTotal, 2);
    }
  }
});

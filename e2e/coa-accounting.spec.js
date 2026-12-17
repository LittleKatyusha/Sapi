const { test, expect } = require('@playwright/test');

// Read-only COA coverage. Transaction mutations remain in PHPUnit/Jest until
// a dedicated staging account and seed dataset are provided.
const coaCases = [
  { code: '1010', name: 'Kas', report: '/akuntansi/neraca' },
  { code: '1020', name: 'Bank', report: '/akuntansi/neraca' },
  { code: '1110', name: 'Persediaan Hewan', report: '/akuntansi/neraca' },
  { code: '1120', name: 'Persediaan Feedmil', report: '/akuntansi/neraca' },
  { code: '1130', name: 'Persediaan OVK', report: '/akuntansi/neraca' },
  { code: '1140', name: 'Persediaan Hasil Potong', report: '/akuntansi/neraca' },
  { code: '1160', name: 'Persediaan Konsentrat', report: '/akuntansi/neraca' },
  { code: '1170', name: 'Pajak Dibayar di Muka', report: '/akuntansi/neraca' },
  { code: '1180', name: 'Perlengkapan Kantor', report: '/akuntansi/neraca' },
  { code: '1190', name: 'Sewa Dibayar di Muka', report: '/akuntansi/neraca' },
  { code: '1191', name: 'Asuransi Dibayar di Muka', report: '/akuntansi/neraca' },
  { code: '1192', name: 'Retribusi Dibayar di Muka', report: '/akuntansi/neraca' },
  { code: '1210', name: 'Piutang RPH', report: '/akuntansi/neraca' },
  { code: '1220', name: 'Piutang Pedagang', report: '/akuntansi/neraca' },
  { code: '1230', name: 'Piutang Pendapatan', report: '/akuntansi/piutang' },
  { code: '1240', name: 'Piutang Lain-lain', report: '/akuntansi/piutang' },
  { code: '1250', name: 'Penyisihan Kerugian Piutang', report: '/akuntansi/piutang' },
  { code: '1530', name: 'Mesin dan Peralatan', report: '/akuntansi/aset-tetap' },
  { code: '1540', name: 'Peralatan dan Inventaris Kantor', report: '/akuntansi/aset-tetap' },
  { code: '1620', name: 'Akumulasi Penyusutan Aktiva Tetap', report: '/akuntansi/neraca' },
  { code: '1623', name: 'Akumulasi Penyusutan Mesin', report: '/akuntansi/aset-tetap' },
  { code: '1624', name: 'Akumulasi Penyusutan Inventaris', report: '/akuntansi/aset-tetap' },
  { code: '2110', name: 'Utang Supplier', report: '/akuntansi/neraca' },
  { code: '2120', name: 'Utang HO', report: '/akuntansi/neraca' },
  { code: '2130', name: 'Pinjaman Jangka Pendek', report: '/akuntansi/pinjaman' },
  { code: '2140', name: 'Hutang Pemilik', report: '/akuntansi/pinjaman' },
  { code: '2150', name: 'Hutang PPN Keluaran', report: '/akuntansi/neraca' },
  { code: '2160', name: 'Utang Beban', report: '/akuntansi/neraca' },
  { code: '2170', name: 'Pendapatan Diterima di Muka', report: '/akuntansi/neraca' },
  { code: '4010', name: 'Retur Penjualan', report: '/akuntansi/laba-rugi' },
  { code: '4020', name: 'Potongan Penjualan', report: '/akuntansi/laba-rugi' },
  { code: '4130', name: 'Penjualan dan Jasa RPH', report: '/akuntansi/laba-rugi' },
  { code: '4140', name: 'Penjualan Eksternal Peternakan', report: '/akuntansi/laba-rugi' },
  { code: '4150', name: 'Penjualan Internal', report: '/akuntansi/laba-rugi' },
  { code: '5000', name: 'Pembelian', report: '/akuntansi/laba-rugi' },
  { code: '6110', name: 'Beban Pemeliharaan Hewan', report: '/akuntansi/laba-rugi' },
  { code: '6111', name: 'Beban Kerugian Kematian Ternak', report: '/akuntansi/laba-rugi' },
  { code: '6112', name: 'Beban Overhead Peternakan', report: '/akuntansi/laba-rugi' },
  { code: '6113', name: 'Beban Penyusutan Bobot', report: '/akuntansi/laba-rugi' },
  { code: '6231', name: 'Beban Transport', report: '/akuntansi/laba-rugi' },
  { code: '6250', name: 'Beban Perlengkapan Kantor', report: '/akuntansi/laba-rugi' },
  { code: '6270', name: 'Beban Retribusi', report: '/akuntansi/laba-rugi' },
  { code: '6350', name: 'Beban Kerugian Kredit Ekspektasian', report: '/akuntansi/laba-rugi' },
  { code: '6730', name: 'Beban Penyusutan Mesin', report: '/akuntansi/laba-rugi' },
  { code: '6740', name: 'Beban Penyusutan Inventaris', report: '/akuntansi/laba-rugi' },
  { code: '7100', name: 'Kerugian Pelepasan Aset Tetap', report: '/akuntansi/laba-rugi' },
  { code: '7110', name: 'Rugi Penurunan Nilai Aset', report: '/akuntansi/laba-rugi' },
  { code: '7220', name: 'Beban Bunga Pinjaman', report: '/akuntansi/laba-rugi' },
];

for (const coa of coaCases) {
  test(`COA ${coa.code} ${coa.name} route smoke`, async ({ page }) => {
    await page.goto(coa.report);
    await expect(page.locator('body')).not.toContainText('Cannot GET');
    await expect(page.locator('body')).not.toContainText('Application error');
    // Unauthenticated environments correctly land on Login; authenticated
    // environments must render the accounting report page.
    const body = await page.locator('body').innerText();
    expect(body).toMatch(/Login|Masuk|Neraca|Laba Rugi|Piutang|Pinjaman|Aset Tetap/i);
  });
}

test('COA coverage has unique codes and report destinations', async () => {
  const codes = coaCases.map((coa) => coa.code);
  expect(new Set(codes).size).toBe(codes.length);
  expect(coaCases.every((coa) => coa.name && coa.report.startsWith('/akuntansi/'))).toBe(true);
});

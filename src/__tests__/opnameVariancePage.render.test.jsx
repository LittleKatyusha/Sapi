import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import opnameVarianceService from '../services/opnameVarianceService';
import OpnameVariancePage from '../pages/reporting/ho/OpnameVariancePage';

jest.mock('../hooks/useDocumentTitle', () => () => {});

jest.mock('../services/opnameVarianceService', () => ({
  __esModule: true,
  default: { getData: jest.fn(), downloadCsv: jest.fn() },
}));

beforeEach(() => {
  opnameVarianceService.getData.mockResolvedValue({
    success: true,
    data: [{
      id: 1,
      pubid: 'pub-1',
      kode_sesi: 'OPF-1',
      tipe_stok: 'FEEDMIL',
      item_name: 'CGF (KG)',
      tanggal_opname: '2026-12-01',
      qty_sistem: '100.000',
      qty_fisik: '98.000',
      selisih: '-2.000',
      nilai_penyesuaian: 10500,
      status: 'APPROVED',
      petugas_name: 'Petugas A',
      pemeriksa_name: 'Pemeriksa B',
      alasan: 'selisih timbangan',
    }],
    summary: {
      total_sesi: 1,
      sesi_surplus: 0,
      sesi_minus: 1,
      qty_selisih: '2.000',
      nilai_surplus: 0,
      nilai_minus: 10500,
      nilai_net: -10500,
    },
    pagination: { current_page: 1, last_page: 1, total: 1 },
  });
});

test('menampilkan ringkasan dan baris variance opname', async () => {
  render(<OpnameVariancePage />);

  await waitFor(() => expect(screen.getAllByText('CGF (KG)').length).toBeGreaterThan(0));

  expect(screen.getByText('Laporan Variance Opname')).toBeInTheDocument();
  expect(screen.getAllByText('Sesi Minus').length).toBeGreaterThan(0);
  expect(screen.getByText(/Nilai Net Variance/)).toBeInTheDocument();
  expect(screen.getAllByText(/−2/).length).toBeGreaterThan(0);
});

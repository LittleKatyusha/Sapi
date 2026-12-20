import { render, screen, waitFor } from '@testing-library/react';
import OpeningBalancePage from './OpeningBalancePage';
import accountingService from '../../services/accountingService';

jest.mock('../../services/accountingService');

describe('OpeningBalancePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({
      data: [{ id: 1, nama_perusahaan: 'PT Test', entitas: 'HO' }],
    });
    accountingService.getCoa.mockResolvedValue({
      data: [
        { id: 1, kode_akun: '1010', nama_akun: 'Kas', is_active: true, is_posting: true },
        { id: 2, kode_akun: '3000', nama_akun: 'Modal Awal', is_active: true, is_posting: true },
      ],
    });
    accountingService.getOpeningBalance.mockResolvedValue({
      data: {
        setting_id: 1,
        tanggal: '2026-01-01',
        status: 'draft',
        journal: null,
        lines: [
          { coa_id: 1, kode_akun: '1010', nama_akun: 'Kas', debit: 1000000, credit: 0, keterangan: 'Kas awal' },
          { coa_id: 2, kode_akun: '3000', nama_akun: 'Modal Awal', debit: 0, credit: 1000000, keterangan: 'Modal awal' },
        ],
      },
    });
  });

  it('menampilkan saldo awal dan tombol aksi', async () => {
    render(<OpeningBalancePage />);

    await waitFor(() => {
      expect(screen.getByText('Saldo Awal')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Simpan Draft/i })).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Posting/i })).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(accountingService.getOpeningBalance).toHaveBeenCalledWith({ setting_id: 1 });
    });

    expect(screen.getAllByText(/1.000.000,00/).length).toBeGreaterThan(0);
  });
});

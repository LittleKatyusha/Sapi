import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ReceivablePage from './ReceivablePage';
import accountingService from '../../services/accountingService';

jest.mock('../../services/accountingService');

describe('ReceivablePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({
      data: [{ id: 1, nama_perusahaan: 'PT Uji Ternak', entitas: 'HO' }],
    });
    accountingService.getReceivableOptions.mockResolvedValue({
      data: {
        bank_accounts: [],
        lawan_accounts: [],
        coa_bank: null,
        offices: [{ id: 1, name: 'HO Uji' }],
        pihak_types: [{ value: 'customer', label: 'Pelanggan' }],
      },
    });
    accountingService.getReceivables.mockResolvedValue({
      data: {
        items: [{
          id: 1,
          no_piutang: 'ARP/HO/202611/0001',
          no_dokumen: 'INV/HO/2026/0001',
          pihak: 'Pelanggan Uji',
          pihak_type: 'customer',
          pihak_type_label: 'Pelanggan',
          jenis: 'pendapatan',
          id_office: 1,
          office_name: 'HO Uji',
          tanggal: '2026-11-29',
          jatuh_tempo: '2026-12-29',
          nilai: 10000000,
          outstanding: 6000000,
          status: 'draft',
          payments: [],
        }],
        total_nilai: 10000000,
        total_outstanding: 6000000,
      },
    });
    accountingService.postReceivable.mockResolvedValue({ data: {} });
  });

  it('menampilkan daftar piutang', async () => {
    render(<ReceivablePage />);

    await waitFor(() => {
      expect(screen.getByText('Piutang')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText('Pelanggan Uji')).toBeInTheDocument();
    });

    expect(screen.getByText('ARP/HO/202611/0001')).toBeInTheDocument();
    expect(screen.getByText('Piutang Pendapatan (1230)')).toBeInTheDocument();
    expect(screen.getByText('Dok: INV/HO/2026/0001')).toBeInTheDocument();
    expect(screen.getByText('HO Uji')).toBeInTheDocument();
    expect(screen.getByText('Pelanggan')).toBeInTheDocument();
  });

  it('menampilkan field informasi tambahan pada form piutang', async () => {
    render(<ReceivablePage />);

    await screen.findByText('Pelanggan Uji');
    fireEvent.click(screen.getByText('Tambah Piutang'));

    expect(screen.getByText('Jenis Pihak')).toBeInTheDocument();
    expect(screen.getByText('No. Dokumen')).toBeInTheDocument();
    expect(screen.getByText('Office / Unit')).toBeInTheDocument();
    expect(screen.getByText('Dokumen Pendukung')).toBeInTheDocument();
    expect(screen.getByText('Akun Lawan (Otomatis)')).toBeInTheDocument();
  });

  it('memuat ulang data secara silent setelah posting', async () => {
    render(<ReceivablePage />);
    await screen.findByText('Pelanggan Uji');
    const initialLoads = accountingService.getReceivables.mock.calls.length;

    fireEvent.click(screen.getByText('Posting'));

    await waitFor(() => expect(accountingService.postReceivable).toHaveBeenCalledWith(1));
    await waitFor(() => expect(accountingService.getReceivables.mock.calls.length).toBeGreaterThan(initialLoads));
    expect(screen.getByText('Pelanggan Uji')).toBeInTheDocument();
  });
});

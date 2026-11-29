import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import LoanPage from './LoanPage';
import accountingService from '../../services/accountingService';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: '/akuntansi/pinjaman', search: '', state: null }),
}), { virtual: true });

jest.mock('../../services/accountingService');

describe('LoanPage', () => {
  const settings = [{ id: 1, nama_perusahaan: 'PT Uji Ternak', entitas: 'HO' }];
  const coa = [
    { id: 10, kode_akun: '1010', nama_akun: 'Bank', tipe: 'Aset', is_posting: true, is_active: true },
    { id: 20, kode_akun: '2130', nama_akun: 'Hutang Bank Jangka Pendek', tipe: 'Kewajiban', is_posting: true, is_active: true },
    { id: 30, kode_akun: '7210', nama_akun: 'Beban Bunga', tipe: 'Beban', is_posting: true, is_active: true },
  ];
  const loanList = {
    items: [
      {
        id: 1,
        kreditur: 'Bank Uji',
        no_perjanjian: 'PK/001',
        jenis: 'pinjaman_bank',
        tanggal_mulai: '2026-08-01',
        pokok: 12000000,
        outstanding_pokok: 11000000,
        tenor_bulan: 12,
        status: 'approved',
        next_due: '2026-09-01',
        next_installment: { pokok: 1000000, bunga: 120000, total: 1120000 },
      },
    ],
    total_pokok: 12000000,
    total_outstanding: 11000000,
  };
  const aging = {
    as_of: '2026-08-31',
    total_outstanding: 11000000,
    gl_balance: 11000000,
    difference: 0,
    is_reconciled: true,
    buckets: { current: 11000000, '1_30': 0, '31_60': 0, '61_90': 0, over_90: 0 },
    loans: [{ id: 1, kreditur: 'Bank Uji', jenis: 'pinjaman_bank', outstanding_pokok: 11000000, overdue_total: 0, next_due: '2026-09-01' }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({ data: settings });
    accountingService.getCoa.mockResolvedValue({ data: coa });
    accountingService.getLoans.mockResolvedValue({ data: loanList });
    accountingService.getLoanAging.mockResolvedValue({ data: aging });
  });

  it('menampilkan daftar pinjaman dan KPI', async () => {
    render(<LoanPage />);

    await waitFor(() => {
      expect(screen.getByText('Pinjaman & Cerukan Bank')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Bank Uji')).toBeInTheDocument();
    });

    expect(screen.getByText('Total Pokok')).toBeInTheDocument();
    expect(screen.getByText('Sisa Pinjaman')).toBeInTheDocument();
    expect(screen.getByText('2026-09-01')).toBeInTheDocument();
    expect(screen.getAllByText('Aktif').length).toBeGreaterThan(0);
    expect(accountingService.getLoans).toHaveBeenCalledWith(expect.objectContaining({
      setting_id: 1,
      page: 1,
      per_page: 10,
      sort_by: 'tanggal_mulai',
      sort_dir: 'desc',
    }));
  });

  it('menampilkan aging dan rekonsiliasi GL 2130', async () => {
    render(<LoanPage />);

    await waitFor(() => {
      expect(screen.getByText('Pinjaman & Cerukan Bank')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Aging & Rekonsiliasi/i }));

    await waitFor(() => {
      expect(screen.getByText(/Outstanding pinjaman cocok dengan saldo GL 2130/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/GL: Rp 11.000.000/i)).toBeInTheDocument();
  });

  it('mengarahkan ke halaman tambah pinjaman', async () => {
    render(<LoanPage />);

    await waitFor(() => {
      expect(screen.getByText('Pinjaman & Cerukan Bank')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Bank Uji')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tambah Pinjaman/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/akuntansi/pinjaman/tambah?setting_id=1');
    });
  });

  it('menampilkan aksi hanya lewat menu titik tiga', async () => {
    render(<LoanPage />);

    await waitFor(() => {
      expect(screen.getByText('Bank Uji')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /^Detail$/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Menu aksi/i }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Lihat Detail/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Pembayaran/i })).toBeInTheDocument();
  });
});

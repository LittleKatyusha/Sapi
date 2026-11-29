import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import LoanFormPage from './LoanFormPage';
import accountingService from '../../services/accountingService';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({}),
  useSearchParams: () => [new URLSearchParams('setting_id=1')],
}), { virtual: true });

jest.mock('../../services/accountingService');

describe('LoanFormPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({
      data: [{ id: 1, nama_perusahaan: 'PT Uji Ternak', entitas: 'HO' }],
    });
    accountingService.getCoa.mockResolvedValue({
      data: [
        { id: 10, kode_akun: '1010', nama_akun: 'Bank', tipe: 'Aset', is_posting: true, is_active: true },
        { id: 20, kode_akun: '2130', nama_akun: 'Hutang Bank Jangka Pendek', tipe: 'Kewajiban', is_posting: true, is_active: true },
        { id: 30, kode_akun: '7220', nama_akun: 'Beban Bunga', tipe: 'Beban', is_posting: true, is_active: true },
      ],
    });
    accountingService.getLoanOptions.mockResolvedValue({
      data: {
        coa_bank: { id: 10, kode_akun: '1010', nama_akun: 'Bank' },
        coa_hutang: { id: 20, kode_akun: '2130', nama_akun: 'Hutang Bank Jangka Pendek' },
        coa_bunga: { id: 30, kode_akun: '7220', nama_akun: 'Beban Bunga' },
        bank_accounts: [{ id: 10, kode_akun: '1010', nama_akun: 'Bank' }],
      },
    });
  });

  it('menampilkan form penuh tanpa selectbox entitas', async () => {
    render(<LoanFormPage />);

    await waitFor(() => {
      expect(screen.getByText('Informasi Perjanjian & Pembiayaan')).toBeInTheDocument();
    });

    expect(screen.getByText(/Entitas: PT Uji Ternak/)).toBeInTheDocument();
    expect(screen.getByText('Dibuat otomatis oleh sistem')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Pilih entitas akunting')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Preview Jadwal/i })).toBeInTheDocument();
  });

  it('membuka preview jadwal dalam modal', async () => {
    accountingService.previewLoan.mockResolvedValue({
      data: {
        total_pokok: 12000000,
        total_bunga: 1440000,
        total_pembayaran: 13440000,
        schedules: [{ ke: 1, tanggal_jatuh_tempo: '2026-09-01', pokok: 1000000, bunga: 120000, total: 1120000 }],
      },
    });

    render(<LoanFormPage />);

    await waitFor(() => {
      expect(screen.getByText('Informasi Perjanjian & Pembiayaan')).toBeInTheDocument();
    });

    const pokokInput = screen.getByLabelText('Pokok Pinjaman');
    fireEvent.change(pokokInput, { target: { value: '12000000' } });
    expect(pokokInput).toHaveValue('12.000.000');
    fireEvent.click(screen.getByRole('button', { name: /Preview Jadwal/i }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    expect(screen.getByText('Total Bunga')).toBeInTheDocument();
    expect(screen.getByText('2026-09-01')).toBeInTheDocument();
  });

  it('berpindah tab ke Akun & Dokumen tanpa scroll halaman', async () => {
    render(<LoanFormPage />);

    await waitFor(() => {
      expect(screen.getByText('Informasi Perjanjian & Pembiayaan')).toBeInTheDocument();
    });

    expect(screen.getByTestId('loan-tab-akun')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Akun & Dokumen/i }));

    expect(screen.getByTestId('loan-tab-akun')).toHaveAttribute('aria-hidden', 'false');
    expect(screen.getByTestId('loan-tab-data')).toHaveAttribute('aria-hidden', 'true');
  });
});

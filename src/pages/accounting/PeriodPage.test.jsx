import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PeriodPage from './PeriodPage';
import accountingService from '../../services/accountingService';

const mockShowSuccess = jest.fn();

jest.mock('../../components/shared/Notification', () => ({
  useNotification: () => ({ showSuccess: mockShowSuccess }),
}));
jest.mock('../../services/accountingService');

describe('PeriodPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockShowSuccess.mockClear();
    accountingService.getSettings.mockResolvedValue({
      data: [{ id: 1, nama_perusahaan: 'PT Test', entitas: 'HO' }],
    });
    accountingService.getPeriods.mockResolvedValue({
      data: [
        { id: 3, kode_periode: '202603', nama_periode: 'Maret 2026', tanggal_mulai: '2026-03-01', tanggal_selesai: '2026-03-31', status: 'closed', bulan: 3 },
        { id: 2, kode_periode: '202602', nama_periode: 'Februari 2026', tanggal_mulai: '2026-02-01', tanggal_selesai: '2026-02-28', status: 'open', bulan: 2 },
        { id: 1, kode_periode: '202601', nama_periode: 'Januari 2026', tanggal_mulai: '2026-01-01', tanggal_selesai: '2026-01-31', status: 'open', bulan: 1 },
      ],
    });
    accountingService.closePeriod.mockResolvedValue({ data: {} });
  });

  it('menonaktifkan tutup periode yang belum berurutan', async () => {
    render(<PeriodPage />);

    await waitFor(() => {
      expect(accountingService.getPeriods).toHaveBeenCalledWith({ setting_id: 1 });
    });

    await waitFor(() => {
      expect(screen.getByText(/tidak dibuat otomatis/i)).toBeInTheDocument();
    });

    const closeButtons = screen.getAllByRole('button', { name: 'Tutup' });
    expect(closeButtons[0]).toBeDisabled();
    expect(closeButtons[1]).toBeEnabled();

    const reopenButton = screen.getByRole('button', { name: 'Reopen' });
    expect(reopenButton).toBeEnabled();

    fireEvent.click(closeButtons[1]);

    await waitFor(() => {
      expect(screen.getByText('Tutup Periode Akunting')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText('Catatan penutupan periode (opsional)')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Catatan penutupan periode/i), {
      target: { value: 'Tutup buku setelah rekonsiliasi' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tutup Periode' }));

    await waitFor(() => {
      expect(accountingService.closePeriod).toHaveBeenCalledWith(1, {
        catatan: 'Tutup buku setelah rekonsiliasi',
      });
    });

    expect(mockShowSuccess).toHaveBeenCalled();
  });
});

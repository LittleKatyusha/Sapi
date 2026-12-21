import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import JournalPage from './JournalPage';
import accountingService from '../../services/accountingService';

const mockShowSuccess = jest.fn();

jest.mock('../../components/shared/Notification', () => ({
  useNotification: () => ({ showSuccess: mockShowSuccess }),
}));
jest.mock('../../services/accountingService');

// react-router-dom v7 hanya ESM sehingga tidak bisa di-resolve Jest (CRA5).
let mockSearchParams = '';
jest.mock(
  'react-router-dom',
  () => ({
    useSearchParams: () => [new URLSearchParams(mockSearchParams), jest.fn()],
  }),
  { virtual: true }
);

describe('JournalPage', () => {
  const mockSettings = [
    { id: 1, nama_perusahaan: 'PT Ternak Jaya', entitas: 'HO' },
  ];

  const mockPeriods = [
    { id: 5, nama_periode: 'November 2026' },
  ];

  const mockJournals = [
    {
      id: 1,
      nomor_jurnal: 'JU-2026-001',
      tanggal: '2026-11-01',
      tipe_jurnal: 'MEMORIAL',
      keterangan: 'Setoran modal',
      total_debit: 1000000,
      total_credit: 1000000,
      status: 'draft',
    },
  ];

  const submittedJournal = {
    ...mockJournals[0],
    status: 'submitted',
    approval: { status: 'pending' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = '';
    accountingService.getSettings.mockResolvedValue({ data: mockSettings });
    accountingService.getCoa.mockResolvedValue({ data: [] });
    accountingService.getPeriods.mockResolvedValue({ data: mockPeriods });
    accountingService.getJournals.mockResolvedValue({ data: mockJournals });
  });

  it('memakai filter tipe jurnal dari query string (deep link Neraca Saldo)', async () => {
    mockSearchParams = 'tipe_jurnal=ADJUSTMENT';

    render(<JournalPage />);

    await waitFor(() => {
      expect(accountingService.getJournals).toHaveBeenCalledWith(
        expect.objectContaining({ setting_id: '1', tipe_jurnal: 'ADJUSTMENT' })
      );
    });
  });

  it('memakai SearchableSelect (template selectbox) untuk entitas dan semua filter', async () => {
    render(<JournalPage />);

    await waitFor(() => {
      expect(screen.getByText('PT Ternak Jaya (HO)')).toBeInTheDocument();
    });

    // entitas + status + tipe jurnal + periode
    expect(screen.getAllByRole('combobox')).toHaveLength(4);
    expect(screen.getAllByText('Semua')).toHaveLength(3);
  });

  it('memuat jurnal untuk entitas terpilih', async () => {
    render(<JournalPage />);

    await waitFor(() => {
      expect(accountingService.getJournals).toHaveBeenCalledWith(
        expect.objectContaining({ setting_id: '1' })
      );
    });

    await waitFor(() => {
      expect(screen.getByText('JU-2026-001')).toBeInTheDocument();
    });
  });

  it('mengirim filter status saat status dipilih dari selectbox', async () => {
    render(<JournalPage />);

    await waitFor(() => {
      expect(screen.getByText('JU-2026-001')).toBeInTheDocument();
    });

    // Combobox kedua = filter Status.
    fireEvent.keyDown(screen.getAllByRole('combobox')[1], { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 });
    fireEvent.click(await screen.findByRole('option', { name: 'posted' }));

    await waitFor(() => {
      expect(accountingService.getJournals).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'posted' })
      );
    });
  });

  it('mengirim filter periode dari selectbox periode', async () => {
    render(<JournalPage />);

    await waitFor(() => {
      expect(screen.getByText('JU-2026-001')).toBeInTheDocument();
    });

    // Combobox keempat = filter Periode.
    fireEvent.keyDown(screen.getAllByRole('combobox')[3], { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 });
    fireEvent.click(await screen.findByRole('option', { name: 'November 2026' }));

    await waitFor(() => {
      expect(accountingService.getJournals).toHaveBeenCalledWith(
        expect.objectContaining({ period_id: '5' })
      );
    });
  });

  it('mengirim approval jurnal melalui modal checker', async () => {
    accountingService.getJournals.mockResolvedValue({ data: [submittedJournal] });
    accountingService.approveJournal.mockResolvedValue({ message: 'Jurnal berhasil disetujui checker.' });

    render(<JournalPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Setujui' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Setujui' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Setujui Jurnal' })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Catatan approval/i), {
      target: { value: 'Sudah diperiksa' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Setujui Jurnal' }));

    await waitFor(() => {
      expect(accountingService.approveJournal).toHaveBeenCalledWith(1, {
        note: 'Sudah diperiksa',
      });
    });

    expect(mockShowSuccess).toHaveBeenCalled();
  });
});

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FixedAssetPage from './FixedAssetPage';
import accountingService from '../../services/accountingService';

jest.mock('../../services/accountingService');
// react-router-dom v7 hanya ESM sehingga tidak bisa di-resolve Jest (CRA5).
jest.mock(
  'react-router-dom',
  () => ({
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

describe('FixedAssetPage', () => {
  const mockSettings = [
    { id: 1, nama_perusahaan: 'Ternasys HO', entitas: 'HO' },
  ];

  const mockAssets = [
    {
      id: 1,
      kode_aset: 'AST-001',
      nama_aset: 'Toyota Hilux',
      kategori: 'kendaraan',
      tipe_valuasi: 'depresiasi',
      harga_perolehan: '120000000',
      akumulasi_depresiasi: '10000000',
      nilai_buku: 110000000,
      umur_bulan: 48,
      status: 'active',
      ref_table: null,
    },
    {
      id: 2,
      kode_aset: 'AST-002',
      nama_aset: 'Emas Batangan',
      kategori: 'logam_mulia',
      tipe_valuasi: 'apresiasi',
      harga_perolehan: '50000000',
      nilai_pasar_terkini: '60000000',
      nilai_buku: 60000000,
      akumulasi_depresiasi: '0',
      status: 'active',
      ref_table: null,
    },
    {
      id: 3,
      kode_aset: 'AST-003',
      nama_aset: 'Mesin Chopper Pakan',
      kategori: 'mesin',
      tipe_valuasi: 'depresiasi',
      harga_perolehan: '200000000',
      akumulasi_depresiasi: '0',
      nilai_buku: 200000000,
      umur_bulan: null, // Auto from purchase, not yet configured
      status: 'active',
      ref_table: 'tr_pembelian_ho_lainlain',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({ data: mockSettings });
    accountingService.getCoa.mockResolvedValue({ data: [] });
    accountingService.getAssets.mockResolvedValue({ data: mockAssets });
  });

  it('renders fixed assets list and summary', async () => {
    render(<FixedAssetPage />);

    expect(await screen.findByText('Manajemen Aset')).toBeInTheDocument();
    expect(await screen.findByText('Toyota Hilux')).toBeInTheDocument();
    expect(await screen.findByText('Emas Batangan')).toBeInTheDocument();
    expect(await screen.findByText('Mesin Chopper Pakan')).toBeInTheDocument();
    expect(screen.getByText(/3 aset pada entitas terpilih/)).toBeInTheDocument();
    expect(screen.getByText(/Belum Diatur/)).toBeInTheDocument();
  });

  it('opens edit modal on atur umur button click for unconfigured assets', async () => {
    render(<FixedAssetPage />);

    const aturBtn = await screen.findByText('Atur Umur');
    fireEvent.click(aturBtn);

    expect(screen.getByText('Atur Parameter & Umur Aset')).toBeInTheDocument();
  });

  it('opens revaluation modal on button click for appreciation assets', async () => {
    render(<FixedAssetPage />);

    const revalBtn = await screen.findByText('Nilai Pasar');
    fireEvent.click(revalBtn);

    expect(screen.getByText('Nilai Pasar Baru')).toBeInTheDocument();
  });

  it('opens disposal modal on lepas button click', async () => {
    render(<FixedAssetPage />);

    const disposeButtons = await screen.findAllByTitle('Lepas aset');
    fireEvent.click(disposeButtons[0]);

    expect(screen.getByText('Lepas Aset')).toBeInTheDocument();
  });

  it('offers manual asset creation and purchase input', async () => {
    render(<FixedAssetPage />);

    expect(await screen.findByText('Input dari Pembelian Lain-Lain')).toBeInTheDocument();
    expect(screen.getByText('Tambah Aset Baru')).toBeInTheDocument();
  });

  it('does not display another entity\'s assets when loading fails', async () => {
    accountingService.getSettings.mockResolvedValue({ data: [...mockSettings, { id: 2, nama_perusahaan: 'RPH', entitas: 'RPH' }] });
    accountingService.getAssets.mockImplementation(({ setting_id }) => setting_id === 1
      ? Promise.resolve({ data: mockAssets })
      : Promise.reject(new Error('Gagal memuat entitas')));
    render(<FixedAssetPage />);
    expect(await screen.findByText('Toyota Hilux')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });
    expect(await screen.findByText('Gagal memuat entitas')).toBeInTheDocument();
    expect(screen.queryByText('Toyota Hilux')).not.toBeInTheDocument();
  });

  it('defaults to previous month end and posts one asset or all assets', async () => {
    accountingService.runDepreciation.mockResolvedValue({ data: { posted: 1, failed: [] } });
    render(<FixedAssetPage />);
    const button = await screen.findByRole('button', { name: 'Jalankan penyusutan Toyota Hilux' });
    const now = new Date();
    const previous = new Date(now.getFullYear(), now.getMonth(), 0);
    const expected = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}-${String(previous.getDate()).padStart(2, '0')}`;
    expect(screen.getByLabelText('Tanggal penyusutan')).toHaveValue(expected);
    expect(screen.queryByRole('button', { name: 'Jalankan penyusutan Mesin Chopper Pakan' })).not.toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() => expect(accountingService.runDepreciation).toHaveBeenCalledWith({ setting_id: 1, tanggal: expected, asset_id: 1 }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Jalankan Penyusutan Semua Aset' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Jalankan Penyusutan Semua Aset' }));
    await waitFor(() => expect(accountingService.runDepreciation).toHaveBeenLastCalledWith({ setting_id: 1, tanggal: expected }));
  });

  it('retains partial failures after refreshing assets', async () => {
    accountingService.runDepreciation.mockResolvedValue({ data: { posted: 1, failed: [{ asset: 'Toyota Hilux', reason: 'Periode terkunci' }] } });
    render(<FixedAssetPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Jalankan penyusutan Toyota Hilux' }));
    await waitFor(() => expect(accountingService.getAssets).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/1 jurnal diposting, 1 aset gagal: Toyota Hilux \(Periode terkunci\)/)).toBeInTheDocument();
  });
});

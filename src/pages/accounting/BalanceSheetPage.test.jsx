import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import BalanceSheetPage from './BalanceSheetPage';
import accountingService from '../../services/accountingService';
import downloadPdf from '../../utils/downloadPdf';

jest.mock('../../services/accountingService');
jest.mock('../../utils/downloadPdf', () => jest.fn());

global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = jest.fn();
window.open = jest.fn();
HTMLAnchorElement.prototype.click = jest.fn();

describe('BalanceSheetPage', () => {
  const mockSettings = [
    { id: 1, nama_perusahaan: 'PT Ternak Jaya', entitas: 'HO' },
  ];

  const mockReport = {
    assets: [
      { id: 101, kode_akun: '1101', nama_akun: 'Kas Utama', amount: 50000000 },
    ],
    liabilities: [
      { id: 201, kode_akun: '2101', nama_akun: 'Utang Usaha', amount: 20000000 },
    ],
    equities: [
      { id: 301, kode_akun: '3101', nama_akun: 'Modal Disetor', amount: 30000000 },
    ],
    // Baris baku dari backend (satu akun = satu baris, tanpa double counting).
    fixed_lines: {
      assets: [
        {
          label: 'Kas dan Bank',
          amount: 50000000,
          rows: [{ id: 101, kode_akun: '1101', nama_akun: 'Kas Utama', amount: 50000000 }],
        },
      ],
      liabilities: [
        {
          label: 'Utang Usaha',
          amount: 20000000,
          rows: [{ id: 201, kode_akun: '2101', nama_akun: 'Utang Usaha', amount: 20000000 }],
        },
      ],
      equities: [
        {
          label: 'Modal Disetor',
          amount: 30000000,
          rows: [{ id: 301, kode_akun: '3101', nama_akun: 'Modal Disetor', amount: 30000000 }],
        },
        { label: 'Laba Tahun Lalu (Belum Ditutup)', amount: 0, rows: [] },
        { label: 'Laba Periode Berjalan', amount: 0, rows: [] },
      ],
    },
    total_asset: 50000000,
    total_liability: 20000000,
    total_equity: 30000000,
    prior_earnings: 0,
    current_earnings: 0,
    total_liability_equity: 50000000,
    is_balanced: true,
  };

  const mockDetail = {
    account: { id: 101, kode_akun: '1210', nama_akun: 'Piutang RPH (HO)', tipe: 'Aset', normal_balance: 'D' },
    as_of: '2026-09-30',
    ending_balance: 228020000,
    total_debit: 239020000,
    total_credit: 11000000,
    total_transactions: 2,
    counterparty_type: 'ar',
    counterparties: [
      {
        counterparty_type: 'rph',
        counterparty_id: 3,
        counterparty_name: 'RPH DEPOK',
        outstanding: 228020000,
        last_activity: '2026-09-05',
      },
    ],
    counterparty_total: 228020000,
    items: [
      {
        id: 1,
        tanggal: '2026-09-02',
        nomor_jurnal: 'SALES/HO/202609/00001',
        pihak: 'RPH DEPOK',
        keterangan: 'Piutang penjualan sapi',
        debit: 184722000,
        credit: 0,
        saldo_berjalan: 184722000,
      },
      {
        id: 2,
        tanggal: '2026-09-05',
        nomor_jurnal: 'SALESPAY/HO/202609/00003',
        pihak: 'RPH DEPOK',
        keterangan: 'Pelunasan piutang',
        debit: 0,
        credit: 11000000,
        saldo_berjalan: 228020000,
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({ data: mockSettings });
    accountingService.getBalanceSheet.mockResolvedValue({ data: mockReport });
    accountingService.getBalanceSheetDetail.mockResolvedValue({ data: mockDetail });
    accountingService.exportBalanceSheet.mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
  });

  it('renders and displays report data after clicking Tampilkan', async () => {
    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getAllByText('50.000.000').length).toBeGreaterThan(0);
    });

    expect(screen.getByText('Kas dan Setara Kas')).toBeInTheDocument();
    expect(screen.getByText('Utang Usaha')).toBeInTheDocument();
    expect(screen.getByText('Neraca seimbang')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Cetak PDF/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Unduh PDF/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Unduh Excel/i })).toBeInTheDocument();
  });

  it('triggers PDF download when Unduh PDF is clicked', async () => {
    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Unduh PDF/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Unduh PDF/i }));

    await waitFor(() => {
      expect(accountingService.exportBalanceSheet).toHaveBeenCalledWith(
        expect.objectContaining({ setting_id: 1 }),
        'pdf'
      );
    });

    expect(downloadPdf).toHaveBeenCalled();
  });

  it('triggers Excel download when Unduh Excel is clicked', async () => {
    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Unduh Excel/i })).toBeInTheDocument();
    });

    accountingService.exportBalanceSheet.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Unduh Excel/i }));

    await waitFor(() => {
      expect(accountingService.exportBalanceSheet).toHaveBeenCalledWith(
        expect.objectContaining({ setting_id: 1 }),
        'xlsx'
      );
    });
  });

  it('membuka popup detail akun berisi rincian per pihak dan transaksi', async () => {
    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByText('Kas dan Setara Kas')).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Detail' })[0]);

    await waitFor(() => {
      expect(screen.getByText('Rincian Piutang per Pihak')).toBeInTheDocument();
    });

    expect(accountingService.getBalanceSheetDetail).toHaveBeenCalledWith(
      expect.objectContaining({ setting_id: 1, coa_id: 201 })
    );
    expect(screen.getByText('Total Per Pihak')).toBeInTheDocument();
    expect(screen.getByText('SALES/HO/202609/00001')).toBeInTheDocument();
    // Nama pihak muncul di rincian per pihak dan di daftar transaksi.
    expect(screen.getAllByText('RPH DEPOK').length).toBeGreaterThan(0);
  });

  it('passes "all" for setting_id when all entities is selected', async () => {
    const multiSettings = [
      { id: 1, nama_perusahaan: 'PT Ternak Jaya', entitas: 'HO' },
      { id: 2, nama_perusahaan: 'RPH Depok', entitas: 'RPH' },
    ];
    accountingService.getSettings.mockResolvedValue({ data: multiSettings });

    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText('PT Ternak Jaya (HO)')).toBeInTheDocument();
    });

    // Entitas Akunting memakai SearchableSelect (template selectbox aplikasi):
    // opsi hanya dirender saat dropdown dibuka.
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 });
    fireEvent.click(await screen.findByRole('option', { name: /Semua Entitas \(Konsolidasi\)/ }));

    await waitFor(() => {
      expect(screen.getByText(/Semua Entitas \(Konsolidasi\)/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Unduh PDF/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Unduh PDF/i }));

    await waitFor(() => {
      expect(accountingService.exportBalanceSheet).toHaveBeenCalledWith(
        expect.objectContaining({ setting_id: 'all' }),
        'pdf'
      );
    });
  });

  it('fallback memisahkan piutang 1210-1240 saat fixed_lines tidak tersedia', async () => {
    accountingService.getBalanceSheet.mockResolvedValue({
      data: {
        ...mockReport,
        fixed_lines: undefined,
        assets: [
          { id: 101, kode_akun: '1010', nama_akun: 'Kas', amount: 50000000 },
          { id: 102, kode_akun: '1210', nama_akun: 'Piutang RPH (HO)', amount: 10000000 },
          { id: 103, kode_akun: '1220', nama_akun: 'Piutang Pedagang (RPH)', amount: 20000000 },
          { id: 104, kode_akun: '1230', nama_akun: 'Piutang Pendapatan', amount: 30000000 },
          { id: 105, kode_akun: '1240', nama_akun: 'Piutang Lain-lain', amount: 40000000 },
        ],
        total_asset: 150000000,
        total_liability_equity: 150000000,
      },
    });

    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByText('Piutang RPH (Intercompany)')).toBeInTheDocument();
    });

    expect(screen.getByText('Piutang Pedagang')).toBeInTheDocument();
    expect(screen.getByText('Piutang Pendapatan')).toBeInTheDocument();
    expect(screen.getByText('Piutang Lain-lain')).toBeInTheDocument();
    expect(screen.getByText('Piutang Dagang')).toBeInTheDocument();
  });

  it('fallback memetakan 1530/1540 ke baris aset tetap berdasarkan kode', async () => {
    accountingService.getBalanceSheet.mockResolvedValue({
      data: {
        ...mockReport,
        fixed_lines: undefined,
        assets: [
          { id: 301, kode_akun: '1530', nama_akun: 'Mesin & Peralatan', amount: 75000000 },
          { id: 302, kode_akun: '1540', nama_akun: 'Inventaris & Prasarana', amount: 25000000 },
          { id: 303, kode_akun: '1180', nama_akun: 'Perlengkapan', amount: 35000 },
          { id: 304, kode_akun: '1622', nama_akun: 'Akumulasi Penyusutan Kendaraan', amount: -2000000 },
          { id: 305, kode_akun: '1650', nama_akun: 'Aset Tetap Dalam Pembangunan', amount: 4000000 },
        ],
        total_asset: 102035000,
        total_liability_equity: 102035000,
      },
    });

    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByText('Mesin dan Peralatan RPH/Kandang')).toBeInTheDocument();
    });

    expect(screen.getByText('Peralatan dan Inventaris Kantor')).toBeInTheDocument();
    expect(screen.getByText('Perlengkapan Kantor')).toBeInTheDocument();
    expect(screen.getAllByText('75.000.000').length).toBeGreaterThan(0);
    expect(screen.getAllByText('25.000.000').length).toBeGreaterThan(0);
    expect(screen.getAllByText('35.000').length).toBeGreaterThan(0);

    // 1650 bukan akumulasi penyusutan: harus masuk Aset Tetap Lainnya.
    const akumRow = screen.getByRole('row', { name: /Akumulasi Penyusutan Aktiva Tetap/ });
    expect(within(akumRow).queryByText('4.000.000')).not.toBeInTheDocument();

    const asetLainRow = screen.getByRole('row', { name: /Aset Tetap Lainnya/ });
    expect(within(asetLainRow).getByText('4.000.000')).toBeInTheDocument();
  });

  it('fallback memetakan liabilitas berdasarkan kode tanpa mencampur pinjaman', async () => {
    accountingService.getBalanceSheet.mockResolvedValue({
      data: {
        ...mockReport,
        fixed_lines: undefined,
        assets: [],
        liabilities: [
          { id: 401, kode_akun: '2110', nama_akun: 'Hutang Supplier', amount: 1000000 },
          { id: 402, kode_akun: '2105', nama_akun: 'Utang Bank Jangka Pendek Lain', amount: 2000000 },
          { id: 403, kode_akun: '2130', nama_akun: 'Hutang Bank Jangka Pendek', amount: 3000000 },
        ],
        total_asset: 0,
        total_liability: 6000000,
        total_equity: 0,
        total_liability_equity: 6000000,
        is_balanced: false,
      },
    });

    render(<BalanceSheetPage />);

    await waitFor(() => {
      expect(screen.getByText(/PT Ternak Jaya/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Tampilkan/i }));

    await waitFor(() => {
      expect(screen.getByRole('row', { name: /Utang Usaha/ })).toBeInTheDocument();
    });

    const utangRow = screen.getByRole('row', { name: /Utang Usaha/ });
    expect(within(utangRow).getByText('1.000.000')).toBeInTheDocument();
    // 2105 bukan utang usaha: tidak boleh ikut ke baris Utang Usaha.
    expect(within(utangRow).queryByText('2.000.000')).not.toBeInTheDocument();

    const pinjamanRow = screen.getByRole('row', { name: /Pinjaman Jangka Pendek dan Cerukan Bank/ });
    expect(within(pinjamanRow).getByText('3.000.000')).toBeInTheDocument();
    // 2110 tidak boleh ikut ke Pinjaman meski sub_kategori-nya "Jangka Pendek".
    expect(within(pinjamanRow).queryByText('1.000.000')).not.toBeInTheDocument();
    expect(within(utangRow).queryByText('3.000.000')).not.toBeInTheDocument();

    const lainRow = screen.getByRole('row', { name: /Utang Lain-lain/ });
    expect(within(lainRow).getByText('2.000.000')).toBeInTheDocument();
  });
});

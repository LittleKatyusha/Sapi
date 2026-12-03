import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NotificationProvider } from '../components/shared/Notification';
import resepKonsentratService from '../services/resepKonsentratService';
import ResepKonsentratPage from '../pages/ho/resepKonsentrat/ResepKonsentratPage';

jest.mock('../hooks/useDocumentTitle', () => () => {});

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/feedmil/resep-konsentrat' }),
}), { virtual: true });

jest.mock('../services/resepKonsentratService', () => ({
  __esModule: true,
  default: {
    getData: jest.fn(),
    show: jest.fn(),
    cancel: jest.fn(),
    opname: jest.fn(),
    opnameHistory: jest.fn(),
    opnameVerify: jest.fn(),
    opnameApprove: jest.fn(),
    opnameCancel: jest.fn(),
    opnameSummary: jest.fn(),
  },
}));

const row = {
  id: 1,
  pid: 'pid-1',
  kode: 'RKP-1',
  name: 'Konsentrat Uji',
  tgl_produksi: '2026-12-01',
  total_jumlah_awal: 100,
  total_jumlah: 90,
  hpp_per_kg: 5000,
  harga_jual_per_kg: 6000,
  is_aktif: 1,
  stok_sistem: '100.000',
  stok_fisik: '98.000',
  stok_selisih: '-2.000',
  opname_status: 'APPROVED',
  opname_kode: 'OPKH-1',
  opname_tanggal: '2026-12-01',
  opname_pending_count: 0,
  opname_pending_status: null,
};

beforeEach(() => {
  resepKonsentratService.opnameSummary.mockResolvedValue({ success: true, data: { pending: 0, counting: 0, verified: 0 } });
  resepKonsentratService.getData.mockResolvedValue({
    success: true,
    data: { data: [row], recordsTotal: 1, recordsFiltered: 1 },
  });
  resepKonsentratService.opnameHistory.mockResolvedValue({
    success: true,
    data: {
      data: [{
        id: 1,
        pubid: 'pub-1',
        pid: 'pid-1',
        kode_sesi: 'OPKH-1',
        item_name: 'Konsentrat Uji',
        tanggal_opname: '2026-12-01',
        qty_sistem: '100.000',
        qty_fisik: '98.000',
        selisih: '-2.000',
        nilai_penyesuaian: 10000,
        sys_acc_journal_id: 99,
        status: 'APPROVED',
        alasan: 'uji',
      }],
      pagination: { current_page: 1, last_page: 1, total: 1 },
    },
  });
});

const renderPage = () => render(
  <NotificationProvider>
    <ResepKonsentratPage />
  </NotificationProvider>,
);

test('renders daftar resep tab with selisih & koreksi columns', async () => {
  const { container } = renderPage();

  await waitFor(() => expect(screen.getAllByText('Konsentrat Uji').length).toBeGreaterThan(0));

  expect(container.textContent).toContain('Selisih Stok (kg)');
  expect(container.textContent).toContain('Koreksi Stok');
  expect(container.textContent).toContain('−2 kg');
  expect(container.textContent).toContain('dikurangi');
});

test('renders stock opname tab', async () => {
  renderPage();

  await waitFor(() => expect(screen.getAllByText('Daftar Resep').length).toBeGreaterThan(0));
  fireEvent.click(screen.getByText('Stock Opname'));

  expect(await screen.findByText('Riwayat Opname Konsentrat HO')).toBeInTheDocument();
  await waitFor(() => expect(screen.getAllByText('OPKH-1').length).toBeGreaterThan(0));
});

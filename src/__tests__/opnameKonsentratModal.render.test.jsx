import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import OpnameKonsentratHistoryModal from '../components/shared/OpnameKonsentratHistoryModal';

const fetchHistory = jest.fn();

const rowsResponse = {
  success: true,
  data: {
    data: [{
      id: 1,
      pid: 'pid-1',
      kode_sesi: 'OPKR-1',
      item_name: 'Konsentrat Uji',
      tanggal_opname: '2026-12-01',
      qty_sistem: '10.000',
      qty_fisik: '9.000',
      selisih: '-1.000',
      nilai_penyesuaian: 5000,
      sys_acc_journal_id: null,
      status: 'VERIFIED',
      alasan: 'uji',
    }],
    pagination: { current_page: 1, last_page: 1, total: 1 },
  },
};

test('modal wrapper renders panel content', async () => {
  fetchHistory.mockResolvedValue(rowsResponse);

  render(
    <OpnameKonsentratHistoryModal
      isOpen
      onClose={() => {}}
      title="Riwayat Opname Konsentrat RPH"
      fetchHistory={fetchHistory}
      onAction={jest.fn()}
    />,
  );

  expect(await screen.findByText('Riwayat Opname Konsentrat RPH')).toBeInTheDocument();
  await waitFor(() => expect(screen.getAllByText('OPKR-1').length).toBeGreaterThan(0));
  expect(screen.getByLabelText('Tutup riwayat')).toBeInTheDocument();
});

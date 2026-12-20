import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PotongSapiBiasaModal from './PotongSapiBiasaModal';
import StokSapiService from '../../../../services/stokSapiService';

jest.mock('../../../../services/stokSapiService', () => ({ __esModule: true, default: {
  getItemPotongOptions: jest.fn(), potongSapiBiasa: jest.fn(), updatePotongSapiBiasa: jest.fn(),
} }));

test('requires split estimate on every output and sends the matching detail field', async () => {
  StokSapiService.getItemPotongOptions.mockResolvedValue({ success: true, data: [
    { id: 11, name: 'Boning A', id_jenis_potong: 1 },
    { id: 12, name: 'Karkas A', id_jenis_potong: 2 },
  ] });
  StokSapiService.updatePotongSapiBiasa.mockResolvedValue({ success: true, message: 'Tersimpan' });
  const user = userEvent.setup();
  render(<PotongSapiBiasaModal isOpen mode="edit" recordPid="cut-pid" onClose={() => {}} cowData={{ pid: 'cow-pid', bobot: 500 }} initialData={{ header: { berat_sapi: 500, berat_karkas: 300 }, detail: [
    { id_jenis_potong: 1, id_item_potong: 11, berat: 150, estimasi_harga_jual_per_kg: 12000 },
    { id_jenis_potong: 2, id_item_potong: 12, berat: 150, estimasi_harga_jual_per_kg: '' },
  ] }} />);

  const firstEstimate = await screen.findByLabelText('Estimasi Harga Jual Titik Pisah Detail 1');
  const secondEstimate = await screen.findByLabelText('Estimasi Harga Jual Titik Pisah Detail 2');
  fireEvent.change(secondEstimate, { target: { value: '15000' } });

  fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));
  await waitFor(() => expect(StokSapiService.updatePotongSapiBiasa).toHaveBeenCalledTimes(1));
  const payload = StokSapiService.updatePotongSapiBiasa.mock.calls[0][0];
  expect(payload.detail).toHaveLength(2);
  expect(payload.detail.map(({ estimasi_harga_jual_per_kg }) => estimasi_harga_jual_per_kg)).toEqual([12000, 15000]);
  expect(Object.keys(payload.detail[0])).toContain('estimasi_harga_jual_per_kg');
});

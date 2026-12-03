import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import OpnameKandangModal from '../pages/RPH/StokSapi/modals/OpnameKandangModal';
import StokSapiService from '../services/stokSapiService';

jest.mock('../services/stokSapiService', () => ({
  __esModule: true,
  default: {
    getOpnameKandangOptions: jest.fn(),
    storeOpnameKandang: jest.fn(),
  },
}));

test('opname kandang modal memuat opsi kandang & sebab kematian', async () => {
  StokSapiService.getOpnameKandangOptions.mockResolvedValue({
    success: true,
    data: {
      kandang: [
        { id: 9, kode: 'K-9', nama: 'Kandang Uji', sistem: 12, kapasitas: 50, label: 'K-9 — Kandang Uji (12 ekor)' },
      ],
      sebab_kematian: [{ id: 1, label: 'Sakit' }],
    },
  });

  render(
    <OpnameKandangModal
      isOpen
      onClose={() => {}}
      onSuccess={() => {}}
    />,
  );

  expect(screen.getByText('Hitung Fisik Ekor per Kandang')).toBeInTheDocument();
  await waitFor(() => expect(StokSapiService.getOpnameKandangOptions).toHaveBeenCalled());
  expect(screen.getByLabelText('Tutup')).toBeInTheDocument();
  expect(screen.getByText('Stok sistem (snapshot)')).toBeInTheDocument();
});

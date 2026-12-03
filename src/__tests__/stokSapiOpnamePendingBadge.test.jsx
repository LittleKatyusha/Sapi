import React from 'react';
import { render, screen } from '@testing-library/react';
import Gate from '../components/InventoryScopeGate';
import StokSapiPage from '../pages/RPH/StokSapi/StokSapiPage';
import HttpClient from '../services/httpClient';
import StokSapiService from '../services/stokSapiService';
import PersediaanHasilPotongService from '../services/persediaanHasilPotongService';

jest.mock('../services/httpClient', () => ({ get: jest.fn() }));
jest.mock('../hooks/useDocumentTitle', () => () => {});
jest.mock('../components/shared/Notification', () => ({
  useNotification: () => ({ showError: jest.fn(), showSuccess: jest.fn() }),
}));
jest.mock('../services/stokSapiService', () => ({
  __esModule: true,
  default: {
    getStokSapiOptions: jest.fn(),
    getStokDetail: jest.fn(),
    getFilterOptions: jest.fn(),
    getPotongPaksaData: jest.fn(),
    getSapiMatiData: jest.fn(),
  },
}));
jest.mock('../services/persediaanHasilPotongService', () => ({
  __esModule: true,
  default: {
    opnameSummary: jest.fn(),
  },
}));
jest.mock('react-data-table-component', () => () => <div />);
jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/rph/stok-sapi' }),
}), { virtual: true });

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.setItem('user', JSON.stringify({ pid: 'login-pid', roles_id: 3, id_office: 99 }));
  HttpClient.get.mockImplementation(async path => ({
    data: path === '/api/auth/me' ? { id: 12, inventory_scope: 'all_rph' } : [{ id: 7, name: 'RPH A' }],
  }));
  StokSapiService.getStokSapiOptions.mockResolvedValue({ success: true, data: { rows: [] } });
  StokSapiService.getStokDetail.mockResolvedValue({ success: true, data: { rows: [] } });
  StokSapiService.getFilterOptions.mockResolvedValue({ success: true, data: {} });
  StokSapiService.getPotongPaksaData.mockResolvedValue({ success: true, data: [] });
  StokSapiService.getSapiMatiData.mockResolvedValue({ success: true, data: [] });
  PersediaanHasilPotongService.opnameSummary.mockImplementation(async type => ({
    success: true,
    data: { pending: type === 'ternak' ? 2 : 1 },
  }));
});

test('badge menampilkan total sesi opname ternak & kandang yang menunggu keputusan', async () => {
  render(<Gate><StokSapiPage /></Gate>);

  expect(await screen.findByText('3 sesi opname menunggu')).toBeInTheDocument();
  expect(PersediaanHasilPotongService.opnameSummary).toHaveBeenCalledWith('ternak');
  expect(PersediaanHasilPotongService.opnameSummary).toHaveBeenCalledWith('ternak_kandang');
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import BayarPage from './BayarPage';
import HttpClient from '../../../../../services/httpClient';

const mockNotify = { showSuccess: jest.fn(), showError: jest.fn() };
jest.mock('../../../../../services/httpClient', () => ({ post: jest.fn() }));
jest.mock('../../../../../components/shared/Notification', () => ({ useNotification: () => mockNotify }));
jest.mock('../../../../../components/shared/SearchableSelect', () => () => null);
jest.mock('../../../../../hooks/usePenjualanSapiUtuh', () => () => ({ loading: false, error: null, bayar: jest.fn(), fetchPembayaranHistory: jest.fn() }));
jest.mock('../../../../../services/penjualanBoningService', () => ({}));
jest.mock('../../../../../services/penjualanKarkasService', () => ({}));
jest.mock('../../../../../services/penjualanKulitService.js', () => ({}));
jest.mock('react-data-table-component', () => () => null);
jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useParams: () => ({ pid: undefined }),
  useSearchParams: () => [new URLSearchParams('type=customer_advance&office_id=1')],
}), { virtual: true });

test('submits customer advance without invoice and uses 2170 endpoint', async () => {
  HttpClient.post.mockResolvedValue({ data: { id: 1 }, message: 'ok' });
  render(<BayarPage />);

  fireEvent.change(screen.getByLabelText('Nama pelanggan/pedagang'), { target: { value: 'Pedagang Uji' } });
  fireEvent.change(screen.getByLabelText('Nominal'), { target: { value: '1500000' } });
  fireEvent.change(screen.getByLabelText('Metode pembayaran'), { target: { value: 'transfer_bca' } });
  fireEvent.click(screen.getByRole('button', { name: 'Simpan Uang Muka' }));

  await waitFor(() => expect(HttpClient.post).toHaveBeenCalledWith('/api/rph/payment/customer-advances', expect.objectContaining({
    office_id: 1, customer_name: 'Pedagang Uji', amount: 1500000, payment_method: 'transfer_bca',
  })));
  expect(mockNotify.showSuccess).toHaveBeenCalledWith('Uang muka pelanggan berhasil dicatat');
});

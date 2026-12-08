import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import InventoryNrvPage from './InventoryNrvPage';
import accountingService from '../../services/accountingService';

jest.mock('../../services/accountingService', () => ({
  getSettings: jest.fn(),
  getInventoryNrvItems: jest.fn(),
  getInventoryNrvAssessments: jest.fn(),
  saveInventoryNrvAssessment: jest.fn(),
  approveInventoryNrvAssessment: jest.fn(),
}));

jest.mock('../../components/shared/SearchableSelect', () => ({ value, onChange, options }) => (
  <select aria-label="Entitas" value={value} onChange={(event) => onChange(event.target.value)}>
    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select>
));

test('calculates NRV and saves item-level assessment', async () => {
  accountingService.getSettings.mockResolvedValue({ data: [{ id: 1, nama_perusahaan: 'HO', entitas: 'HO' }] });
  accountingService.getInventoryNrvItems.mockResolvedValue({ data: [{ item_ref: '7', item_name: 'Feed A', quantity: 10, cost_value: 1000, coa_id: 2 }] });
  accountingService.getInventoryNrvAssessments.mockResolvedValue({ data: [] });
  accountingService.saveInventoryNrvAssessment.mockResolvedValue({ data: {} });

  render(<InventoryNrvPage />);
  await screen.findByText('Feed A | Qty 10');
  fireEvent.change(screen.getByLabelText('Item'), { target: { value: '7' } });
  fireEvent.change(screen.getByLabelText('Estimasi harga jual'), { target: { value: '80' } });
  fireEvent.change(screen.getByLabelText('Biaya penyelesaian'), { target: { value: '5' } });
  fireEvent.change(screen.getByLabelText('Biaya penjualan'), { target: { value: '5' } });
  fireEvent.change(screen.getByLabelText('Dasar penilaian / referensi bukti'), { target: { value: 'Dokumen harga pasar' } });
  expect(screen.getByText(/Perkiraan write-down: Rp 300/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Simpan Draft' }));

  await waitFor(() => expect(accountingService.saveInventoryNrvAssessment).toHaveBeenCalledWith(expect.objectContaining({
    setting_id: 1, inventory_group: 'feedmil', item_ref: '7', selling_price: 80, completion_cost: 5, selling_cost: 5,
  })));
});

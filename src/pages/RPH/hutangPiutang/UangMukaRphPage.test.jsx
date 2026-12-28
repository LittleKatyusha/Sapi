import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import UangMukaRphPage from './UangMukaRphPage';
import CustomerAdvanceRphService from '../../../services/customerAdvanceRphService';

jest.mock('../../../services/customerAdvanceRphService', () => ({
  __esModule: true,
  default: {
    list: jest.fn(),
    receive: jest.fn(),
    allocate: jest.fn(),
  },
}));

test('renders UangMukaRphPage with data and summary', async () => {
  CustomerAdvanceRphService.list.mockResolvedValue({
    success: true,
    data: [
      {
        id: 1,
        customer_name: 'Pedagang Jaya',
        received_at: '2026-12-28',
        amount: 5000000,
        allocated_amount: 2000000,
        outstanding_amount: 3000000,
        payment_method: 'transfer_bca',
        reference: 'SO-001',
        status: 'partial',
      },
    ],
  });

  render(<UangMukaRphPage />);

  expect(screen.getByText(/Uang Muka Pelanggan RPH/i)).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByText('Pedagang Jaya')).toBeInTheDocument();
  });
  expect(screen.getByText('SO-001')).toBeInTheDocument();
  expect(screen.getByText('Offset')).toBeInTheDocument();
});

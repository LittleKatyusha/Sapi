import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import accountingService from '../../services/accountingService';
import AuditTrailPage from './AuditTrailPage';
import ExceptionDashboardPage from './ExceptionDashboardPage';
import BankReconciliationPage from './BankReconciliationPage';
import EquityStatementPage from './EquityStatementPage';
import CostCenterPage from './CostCenterPage';
import BudgetPage from './BudgetPage';
import RecurringJournalPage from './RecurringJournalPage';
import TaxRulePage from './TaxRulePage';
import AllocationPage from './AllocationPage';
import ConsolidationPage from './ConsolidationPage';
import SubledgerPage from './SubledgerPage';

jest.mock('../../services/accountingService');
jest.mock('react-router-dom', () => ({
  MemoryRouter: ({ children }) => children,
  Link: ({ children }) => children,
}), { virtual: true });

const settings = [
  { id: 1, nama_perusahaan: 'PT Ternak Jaya', entitas: 'HO' },
  { id: 2, nama_perusahaan: 'RPH Bandung', entitas: 'RPH' },
];
const accounts = [
  { id: 10, kode_akun: '1010', nama_akun: 'Kas', is_posting: true },
  { id: 11, kode_akun: '1110', nama_akun: 'Persediaan', is_posting: true },
];

const renderPage = (page) => render(<MemoryRouter>{page}</MemoryRouter>);

describe('accounting control pages (P1-10)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    accountingService.getSettings.mockResolvedValue({ data: settings });
    accountingService.getCoa.mockResolvedValue({ data: accounts });
  });

  it('renders audit trail rows from the API paginator envelope', async () => {
    accountingService.getAuditLogs.mockResolvedValue({
      status: 'ok',
      data: {
        data: [{
          id: 1,
          user_id: 7,
          action: 'journal_posted',
          model: 'App\\Models\\Accounting\\Journal',
          model_id: '12',
          reason: 'Posting jurnal',
          old_values: { status: 'submitted' },
          new_values: { status: 'posted' },
          created_at: '2026-12-21T10:00:00Z',
        }],
        current_page: 1,
        last_page: 1,
        total: 1,
      },
      message: 'Data audit log berhasil diambil.',
    });

    renderPage(<AuditTrailPage />);

    await waitFor(() => expect(screen.getByText('journal_posted')).toBeInTheDocument());
    expect(screen.getByText('Posting jurnal')).toBeInTheDocument();
    expect(screen.getByText('1 baris')).toBeInTheDocument();
  });

  it('renders exception dashboard categories', async () => {
    accountingService.getExceptionsDashboard.mockResolvedValue({
      data: {
        old_drafts: [{ id: 1, nomor_jurnal: 'JU-001', tanggal: '2026-12-01', total_debit: 100, total_credit: 100, period: { nama_periode: 'Desember 2026' } }],
        unbalanced_journals: [{ id: 2, nomor_jurnal: 'JU-002', status: 'draft', tanggal: '2026-12-02', total_debit: 90, total_credit: 80 }],
        closing_soon_periods: [{ id: 3, kode_periode: '202612', nama_periode: 'Desember 2026', tanggal_selesai: '2026-12-31', status: 'open' }],
      },
    });

    renderPage(<ExceptionDashboardPage />);

    await waitFor(() => expect(screen.getByText('JU-001')).toBeInTheDocument());
    expect(screen.getByText('JU-002')).toBeInTheDocument();
    expect(screen.getByText('202612')).toBeInTheDocument();
  });

  it('renders bank reconciliation summary', async () => {
    accountingService.getBankReconciliation.mockResolvedValue({
      data: {
        gl_balance: 1000,
        bank_statement_balance: 1000,
        variance: 0,
        is_reconciled: true,
        accounts: [{ id: 10, kode_akun: '1010', nama_akun: 'Kas', saldo: 1000 }],
      },
    });

    renderPage(<BankReconciliationPage />);

    await waitFor(() => expect(screen.getAllByText(/1\.000/).length).toBeGreaterThan(0));
    expect(screen.getByText('Tie-out dengan GL.')).toBeInTheDocument();
    expect(screen.getByText('Kas')).toBeInTheDocument();
  });

  it('renders equity statement and tie-out warning', async () => {
    accountingService.getEquityStatement.mockResolvedValue({
      data: {
        saldo_awal: 1000,
        laba_bersih: 200,
        mutasi_modal: [{ coa_id: 31, kode_akun: '3100', nama_akun: 'Modal', debit: 0, credit: 100, amount: 100 }],
        total_mutasi_modal: 100,
        saldo_akhir: 1300,
        balance_sheet_equity: 1200,
        is_reconciled: false,
      },
    });

    renderPage(<EquityStatementPage />);

    await waitFor(() => expect(screen.getByRole('button', { name: 'Tampilkan' })).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan' }));

    await waitFor(() => expect(screen.getByText('Saldo Awal')).toBeInTheDocument());
    expect(screen.getByText(/belum tie-out/)).toBeInTheDocument();
    expect(screen.getByText('Modal')).toBeInTheDocument();
  });

  it('renders cost center list', async () => {
    accountingService.getCostCenters.mockResolvedValue({
      data: [{ id: 1, kode: 'CC-OPS', nama: 'Operasional', tipe: 'cost', is_active: true }],
    });

    renderPage(<CostCenterPage />);

    await waitFor(() => expect(screen.getByText('CC-OPS')).toBeInTheDocument());
    expect(screen.getByText('Operasional')).toBeInTheDocument();
  });

  it('renders budget page with period and cost center controls', async () => {
    accountingService.getPeriods.mockResolvedValue({ data: [{ id: 5, nama_periode: 'Desember 2026' }] });
    accountingService.getCostCenters.mockResolvedValue({ data: [{ id: 1, kode: 'CC-OPS', nama: 'Operasional', tipe: 'cost', is_active: true }] });
    accountingService.getBudgets.mockResolvedValue({ data: [] });
    accountingService.getBudgetVariance.mockResolvedValue({ data: [] });

    renderPage(<BudgetPage />);

    await waitFor(() => expect(screen.getByText(/Anggaran & Realisasi/)).toBeInTheDocument());
    await waitFor(() => expect(accountingService.getBudgets).toHaveBeenCalled());
  });

  it('renders recurring journal templates', async () => {
    accountingService.getRecurring.mockResolvedValue({ data: [] });

    renderPage(<RecurringJournalPage />);

    await waitFor(() => expect(screen.getByText('Template Baru')).toBeInTheDocument());
    expect(screen.getByText('Belum ada template jurnal berulang.')).toBeInTheDocument();
  });

  it('renders tax rules', async () => {
    accountingService.getTaxRules.mockResolvedValue({
      data: [{ id: 1, kode_pajak: 'PPN', nama_pajak: 'PPN 11%', tarif: 11, coa_pajak_id: 10, is_inclusive: false, is_active: true }],
    });

    renderPage(<TaxRulePage />);

    await waitFor(() => expect(screen.getByText('PPN 11%')).toBeInTheDocument());
    expect(screen.getByText('Kalkulator Pajak')).toBeInTheDocument();
  });

  it('renders allocation configurations', async () => {
    accountingService.getAllocations.mockResolvedValue({
      data: [{ id: 1, nama_alokasi: 'Alokasi Listrik', coa_sumber_id: 10, coa_sumber: accounts[0], targets: [{ cost_center_id: 1, rasio: 100 }] }],
    });
    accountingService.getCostCenters.mockResolvedValue({
      data: [{ id: 1, kode: 'CC-OPS', nama: 'Operasional', tipe: 'cost', is_active: true }],
    });

    renderPage(<AllocationPage />);

    await waitFor(() => expect(screen.getByText('Alokasi Listrik')).toBeInTheDocument());
    expect(screen.getByText(/P2-01/)).toBeInTheDocument();
  });

  it('loads consolidated trial balance', async () => {
    accountingService.getConsolidatedTrialBalance.mockResolvedValue({
      data: {
        accounts: [{ kode_akun: '1010', nama_akun: 'Kas', debit: 1000, credit: 0 }],
        total_debit: 1000,
        total_credit: 1000,
        is_balanced: true,
      },
    });

    renderPage(<ConsolidationPage />);

    await waitFor(() => expect(screen.getByText(/2 entitas/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan' }));

    await waitFor(() => expect(screen.getByText('Neraca Saldo Konsolidasi')).toBeInTheDocument());
    expect(accountingService.getConsolidatedTrialBalance).toHaveBeenCalledWith(expect.objectContaining({ setting_ids: [1, 2] }));
  });

  it('renders AR subledger aging', async () => {
    accountingService.getArAging.mockResolvedValue({
      data: {
        as_of: '2026-12-21',
        total_outstanding: 500,
        buckets: { current: 500, b31_60: 0, b61_90: 0, b91_120: 0, b120: 0 },
        counterparties: [{ counterparty_type: 'customer', counterparty_id: 1, counterparty_name: 'PT Pembeli', outstanding: 500, buckets: { current: 500, b31_60: 0, b61_90: 0, b91_120: 0, b120: 0 } }],
      },
    });

    renderPage(<SubledgerPage />);

    await waitFor(() => expect(screen.getByText('PT Pembeli')).toBeInTheDocument());
    expect(screen.getByText('Total Outstanding')).toBeInTheDocument();
  });
});


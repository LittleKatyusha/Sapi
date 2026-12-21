import { lazy } from 'react';

const CoaPage = lazy(() => import('../pages/accounting/CoaPage'));
const JournalPage = lazy(() => import('../pages/accounting/JournalPage'));
const LedgerPage = lazy(() => import('../pages/accounting/LedgerPage'));
const TrialBalancePage = lazy(() => import('../pages/accounting/TrialBalancePage'));
const IncomeStatementPage = lazy(() => import('../pages/accounting/IncomeStatementPage'));
const BalanceSheetPage = lazy(() => import('../pages/accounting/BalanceSheetPage'));
const CashFlowPage = lazy(() => import('../pages/accounting/CashFlowPage'));
const SettingPage = lazy(() => import('../pages/accounting/SettingPage'));
const PeriodPage = lazy(() => import('../pages/accounting/PeriodPage'));
const OpeningBalancePage = lazy(() => import('../pages/accounting/OpeningBalancePage'));
const FixedAssetPage = lazy(() => import('../pages/accounting/FixedAssetPage'));
const AssetOpnamePage = lazy(() => import('../pages/accounting/AssetOpnamePage'));
const SuppliesOpnamePage = lazy(() => import('../pages/accounting/SuppliesOpnamePage'));
const SuppliesStockCardPage = lazy(() => import('../pages/accounting/SuppliesStockCardPage'));
const SuppliesReconciliationPage = lazy(() => import('../pages/accounting/SuppliesReconciliationPage'));
const InventoryNrvPage = lazy(() => import('../pages/accounting/InventoryNrvPage'));
const PrepaidRetributionPage = lazy(() => import('../pages/accounting/PrepaidRetributionPage'));
const LoanPage = lazy(() => import('../pages/accounting/LoanPage'));
const ReceivablePage = lazy(() => import('../pages/accounting/ReceivablePage'));
const LoanFormPage = lazy(() => import('../pages/accounting/LoanFormPage'));
const AccountingGuidePage = lazy(() => import('../pages/accounting/AccountingGuidePage'));
const AuditTrailPage = lazy(() => import('../pages/accounting/AuditTrailPage'));
const ExceptionDashboardPage = lazy(() => import('../pages/accounting/ExceptionDashboardPage'));
const BankReconciliationPage = lazy(() => import('../pages/accounting/BankReconciliationPage'));
const EquityStatementPage = lazy(() => import('../pages/accounting/EquityStatementPage'));
const BudgetPage = lazy(() => import('../pages/accounting/BudgetPage'));
const CostCenterPage = lazy(() => import('../pages/accounting/CostCenterPage'));
const RecurringJournalPage = lazy(() => import('../pages/accounting/RecurringJournalPage'));
const TaxRulePage = lazy(() => import('../pages/accounting/TaxRulePage'));
const AllocationPage = lazy(() => import('../pages/accounting/AllocationPage'));
const ConsolidationPage = lazy(() => import('../pages/accounting/ConsolidationPage'));
const SubledgerPage = lazy(() => import('../pages/accounting/SubledgerPage'));

/**
 * Single source of truth for accounting page routes. AppSecure and the
 * production route builder both consume this list so a page can never be
 * linked from the menu without an actual route (P1-10).
 */
export const accountingRoutes = [
  { path: '/akuntansi/coa', element: <CoaPage /> },
  { path: '/akuntansi/reklasifikasi-coa', element: <CoaPage /> },
  { path: '/akuntansi/jurnal', element: <JournalPage /> },
  { path: '/akuntansi/buku-besar', element: <LedgerPage /> },
  { path: '/akuntansi/buku-besar-pembantu', element: <SubledgerPage /> },
  { path: '/akuntansi/neraca-saldo', element: <TrialBalancePage /> },
  { path: '/akuntansi/laba-rugi', element: <IncomeStatementPage /> },
  { path: '/akuntansi/neraca', element: <BalanceSheetPage /> },
  { path: '/akuntansi/arus-kas', element: <CashFlowPage /> },
  { path: '/akuntansi/perubahan-ekuitas', element: <EquityStatementPage /> },
  { path: '/akuntansi/konsolidasi', element: <ConsolidationPage /> },
  { path: '/akuntansi/audit-trail', element: <AuditTrailPage /> },
  { path: '/akuntansi/exception-dashboard', element: <ExceptionDashboardPage /> },
  { path: '/akuntansi/rekonsiliasi-bank', element: <BankReconciliationPage /> },
  { path: '/akuntansi/tutup-tahun', element: <PeriodPage /> },
  { path: '/akuntansi/anggaran', element: <BudgetPage /> },
  { path: '/akuntansi/pusat-biaya', element: <CostCenterPage /> },
  { path: '/akuntansi/pajak', element: <TaxRulePage /> },
  { path: '/akuntansi/alokasi-biaya', element: <AllocationPage /> },
  { path: '/akuntansi/jurnal-berulang', element: <RecurringJournalPage /> },
  { path: '/akuntansi/setting', element: <SettingPage /> },
  { path: '/akuntansi/pengaturan', element: <SettingPage /> },
  { path: '/akuntansi/periode', element: <PeriodPage /> },
  { path: '/akuntansi/saldo-awal', element: <OpeningBalancePage /> },
  { path: '/akuntansi/aset-tetap', element: <FixedAssetPage /> },
  { path: '/akuntansi/opname-aset', element: <AssetOpnamePage /> },
  { path: '/akuntansi/opname-perlengkapan', element: <SuppliesOpnamePage /> },
  { path: '/akuntansi/kartu-stok-perlengkapan', element: <SuppliesStockCardPage /> },
  { path: '/akuntansi/rekonsiliasi-perlengkapan', element: <SuppliesReconciliationPage /> },
  { path: '/akuntansi/penilaian-nrv', element: <InventoryNrvPage /> },
  { path: '/akuntansi/retribusi-dibayar-dimuka', element: <PrepaidRetributionPage /> },
  { path: '/akuntansi/pinjaman', element: <LoanPage /> },
  { path: '/akuntansi/piutang', element: <ReceivablePage /> },
  { path: '/akuntansi/pinjaman/tambah', element: <LoanFormPage /> },
  { path: '/akuntansi/pinjaman/edit/:id', element: <LoanFormPage /> },
  { path: '/akuntansi/panduan', element: <AccountingGuidePage /> },
  { path: '/akuntansi/petunjuk', element: <AccountingGuidePage /> },
];


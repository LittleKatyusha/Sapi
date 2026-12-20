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
const AccountingGuidePage = lazy(() => import('../pages/accounting/AccountingGuidePage'));
const PrepaidRetributionPage = lazy(() => import('../pages/accounting/PrepaidRetributionPage'));
const LoanPage = lazy(() => import('../pages/accounting/LoanPage'));
const ReceivablePage = lazy(() => import('../pages/accounting/ReceivablePage'));
const LoanFormPage = lazy(() => import('../pages/accounting/LoanFormPage'));

export const accountingRoutes = [
  { path: '/akuntansi/coa', element: <CoaPage /> },
  { path: '/akuntansi/reklasifikasi-coa', element: <CoaPage /> },
  { path: '/akuntansi/jurnal', element: <JournalPage /> },
  { path: '/akuntansi/buku-besar', element: <LedgerPage /> },
  { path: '/akuntansi/neraca-saldo', element: <TrialBalancePage /> },
  { path: '/akuntansi/laba-rugi', element: <IncomeStatementPage /> },
  { path: '/akuntansi/neraca', element: <BalanceSheetPage /> },
  { path: '/akuntansi/arus-kas', element: <CashFlowPage /> },
  { path: '/akuntansi/setting', element: <SettingPage /> },
  { path: '/akuntansi/periode', element: <PeriodPage /> },
  { path: '/akuntansi/saldo-awal', element: <OpeningBalancePage /> },
  { path: '/akuntansi/aset-tetap', element: <FixedAssetPage /> },
  { path: '/akuntansi/panduan', element: <AccountingGuidePage /> },
  { path: '/akuntansi/retribusi-dibayar-dimuka', element: <PrepaidRetributionPage /> },
  { path: '/akuntansi/pinjaman', element: <LoanPage /> },
  { path: '/akuntansi/piutang', element: <ReceivablePage /> },
  { path: '/akuntansi/pinjaman/tambah', element: <LoanFormPage /> },
  { path: '/akuntansi/pinjaman/edit/:id', element: <LoanFormPage /> },
  { path: '/akuntansi/petunjuk', element: <AccountingGuidePage /> },
];

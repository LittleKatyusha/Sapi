import httpClient from './httpClient';

const BASE_URL = '/api/accounting';

const accountingService = {
  getSettings: () => httpClient.get(`${BASE_URL}/settings`),
  createSetting: (data) => httpClient.post(`${BASE_URL}/settings`, data),
  updateSetting: (id, data) => httpClient.put(`${BASE_URL}/settings/${id}`, data),

  getPeriods: (params = {}) => httpClient.get(`${BASE_URL}/periods`, { params, cache: false }),
  createPeriod: (data) => httpClient.post(`${BASE_URL}/periods`, data),
  closePeriod: (id, data = {}) => httpClient.post(`${BASE_URL}/periods/${id}/close`, data),
  closeYear: (id, data = {}) => httpClient.post(`${BASE_URL}/periods/${id}/close-year`, data),
  postClosingEntries: (id, data = {}) => httpClient.post(`${BASE_URL}/periods/${id}/closing-entries`, data),
  reopenPeriod: (id, data) => httpClient.post(`${BASE_URL}/periods/${id}/reopen`, data),

  // P1-02 Saldo Awal
  getOpeningBalance: (params = {}) => httpClient.get(`${BASE_URL}/opening-balance`, { params, cache: false }),
  saveOpeningBalance: (data) => httpClient.post(`${BASE_URL}/opening-balance`, data),
  postOpeningBalance: (data) => httpClient.post(`${BASE_URL}/opening-balance/post`, data),
  resetOpeningBalance: (data) => httpClient.post(`${BASE_URL}/opening-balance/reset`, data),

  getCoa: (params = {}) => httpClient.get(`${BASE_URL}/coa`, { params }),
  getCoaTree: () => httpClient.get(`${BASE_URL}/coa/tree`),
  createCoa: (data) => httpClient.post(`${BASE_URL}/coa`, data),
  updateCoa: (id, data) => httpClient.put(`${BASE_URL}/coa/${id}`, data),
  deleteCoa: (id) => httpClient.delete(`${BASE_URL}/coa/${id}`),
  reclassifyCoaHistory: (data) => httpClient.post(`${BASE_URL}/coa/reclassify-history`, data),

  getMappings: (params = {}) => httpClient.get(`${BASE_URL}/mappings`, { params }),
  createMapping: (data) => httpClient.post(`${BASE_URL}/mappings`, data),
  deleteMapping: (id) => httpClient.delete(`${BASE_URL}/mappings/${id}`),

  // Pinjaman & cerukan bank
  getLoans: (params = {}) => httpClient.get(`${BASE_URL}/loans`, { params, cache: false }),
  getLoanOptions: (params = {}) => httpClient.get(`${BASE_URL}/loans/options`, { params, cache: false }),
  createLoan: (data) => httpClient.post(`${BASE_URL}/loans`, data),
  previewLoan: (data) => httpClient.post(`${BASE_URL}/loans/preview`, data),
  getLoan: (id) => httpClient.get(`${BASE_URL}/loans/${id}`, { cache: false }),
  updateLoan: (id, data) => httpClient.put(`${BASE_URL}/loans/${id}`, data),
  submitLoan: (id) => httpClient.post(`${BASE_URL}/loans/${id}/submit`),
  approveLoan: (id, data = {}) => httpClient.post(`${BASE_URL}/loans/${id}/approve`, data),
  payLoan: (id, data) => httpClient.post(`${BASE_URL}/loans/${id}/payments`, data),
  voidLoan: (id, data) => httpClient.post(`${BASE_URL}/loans/${id}/void`, data),
  uploadLoanDocument: (id, formData) => httpClient.post(`${BASE_URL}/loans/${id}/document`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getLoanDocumentUrl: (id) => httpClient.get(`${BASE_URL}/loans/${id}/document`, { cache: false }),
  getLoanAging: (params = {}) => httpClient.get(`${BASE_URL}/loans/aging`, { params, cache: false }),
  getLoanReconciliation: (params = {}) => httpClient.get(`${BASE_URL}/loans/reconcile`, { params, cache: false }),

  // Piutang non-usaha (Piutang Pendapatan 1230 & Piutang Lain-lain 1240)
  getReceivables: (params = {}) => httpClient.get(`${BASE_URL}/receivables`, { params }),
  getReceivableOptions: (params = {}) => httpClient.get(`${BASE_URL}/receivables/options`, { params }),
  getReceivable: (id) => httpClient.get(`${BASE_URL}/receivables/${id}`),
  createReceivable: (data) => httpClient.post(`${BASE_URL}/receivables`, data),
  updateReceivable: (id, data) => httpClient.put(`${BASE_URL}/receivables/${id}`, data),
  postReceivable: (id) => httpClient.post(`${BASE_URL}/receivables/${id}/post`),
  payReceivable: (id, data) => httpClient.post(`${BASE_URL}/receivables/${id}/payments`, data),
  voidReceivable: (id, data) => httpClient.post(`${BASE_URL}/receivables/${id}/void`, data),
  postReceivableEcl: (data) => httpClient.post(`${BASE_URL}/receivables/ecl`, data),
  uploadReceivableDocument: (id, formData) => httpClient.post(`${BASE_URL}/receivables/${id}/document`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getReceivableDocumentUrl: (id) => httpClient.get(`${BASE_URL}/receivables/${id}/document`),

  getJournals: (params = {}) => httpClient.get(`${BASE_URL}/journals`, { params, cache: false }),
  getJournal: (id) => httpClient.get(`${BASE_URL}/journals/${id}`, { cache: false }),
  createJournal: (data) => httpClient.post(`${BASE_URL}/journals`, data),
  updateJournal: (id, data) => httpClient.put(`${BASE_URL}/journals/${id}`, data),
  submitJournal: (id) => httpClient.post(`${BASE_URL}/journals/${id}/submit`),
  postJournal: (id) => httpClient.post(`${BASE_URL}/journals/${id}/post`),
  approveJournal: (id, data = {}) => httpClient.post(`${BASE_URL}/journals/${id}/approve`, data),
  rejectJournal: (id, data = {}) => httpClient.post(`${BASE_URL}/journals/${id}/reject`, data),
  voidJournal: (id, data = {}) => httpClient.post(`${BASE_URL}/journals/${id}/void`, data),

  getGeneralLedger: (params) => httpClient.get(`${BASE_URL}/reports/general-ledger`, { params, cache: false }),
  getTrialBalance: (params) => httpClient.get(`${BASE_URL}/reports/trial-balance`, { params }),
  getTrialBalanceDetail: (params) => httpClient.get(`${BASE_URL}/reports/trial-balance/detail`, { params }),
  getTrialBalanceAdjustments: (params) => httpClient.get(`${BASE_URL}/reports/trial-balance/adjustments`, { params }),
  exportTrialBalance: (params, format = 'pdf') =>
    httpClient.get(`${BASE_URL}/reports/trial-balance`, {
      params: { ...params, export: format },
      responseType: 'blob',
    }),
  getIncomeStatement: (params) => httpClient.get(`${BASE_URL}/reports/income-statement`, { params, cache: false }),
  getIncomeStatementDetail: (params) => httpClient.get(`${BASE_URL}/reports/income-statement/detail`, { params, cache: false }),
  postInventoryPeriodEnd: (data) => httpClient.post(`${BASE_URL}/inventory/period-end`, data),
  getInventoryReconciliation: (params) => httpClient.get(`${BASE_URL}/reports/inventory-reconciliation`, { params }),
  getBalanceSheet: (params) => httpClient.get(`${BASE_URL}/reports/balance-sheet`, { params }),
  getBalanceSheetDetail: (params) => httpClient.get(`${BASE_URL}/reports/balance-sheet/detail`, { params }),
  getCashFlow: (params) => httpClient.get(`${BASE_URL}/reports/cash-flow`, { params }),
  getEquityStatement: (params) => httpClient.get(`${BASE_URL}/reports/equity-statement`, { params, cache: false }),
  createSuppliesAdjustment: (data) => httpClient.post(`${BASE_URL}/journals/supplies-adjustment`, data),
  getCoaBalance: (id, params) => httpClient.get(`${BASE_URL}/coa/${id}/balance`, { params }),
  getBankReconciliation: (params) => httpClient.get(`${BASE_URL}/reports/bank-reconciliation`, { params, cache: false }),
  getArAging: (params) => httpClient.get(`${BASE_URL}/subledger/ar/aging`, { params, cache: false }),
  getApAging: (params) => httpClient.get(`${BASE_URL}/subledger/ap/aging`, { params, cache: false }),
  getArOutstanding: (params) => httpClient.get(`${BASE_URL}/subledger/ar/outstanding`, { params, cache: false }),
  getApOutstanding: (params) => httpClient.get(`${BASE_URL}/subledger/ap/outstanding`, { params, cache: false }),

  exportCoa: (params = {}, format = 'pdf') =>
    httpClient.get(`${BASE_URL}/coa`, { params: { ...params, export: format }, responseType: 'blob' }),
  exportGeneralLedger: (params, format = 'csv') =>
    httpClient.get(`${BASE_URL}/reports/general-ledger`, { params: { ...params, export: format }, responseType: 'blob' }),
  exportIncomeStatement: (params, format = 'pdf') =>
    httpClient.get(`${BASE_URL}/reports/income-statement`, { params: { ...params, export: format }, responseType: 'blob' }),
  exportBalanceSheet: (params, format = 'pdf') =>
    httpClient.get(`${BASE_URL}/reports/balance-sheet`, { params: { ...params, export: format }, responseType: 'blob' }),
  exportCashFlow: (params, format = 'pdf') =>
    httpClient.get(`${BASE_URL}/reports/cash-flow`, { params: { ...params, export: format }, responseType: 'blob' }),

  getAuditLogs: (params = {}) => httpClient.get(`${BASE_URL}/audit-logs`, { params, cache: false }),
  getExceptionsDashboard: (params = {}) => httpClient.get(`${BASE_URL}/dashboard/exceptions`, { params, cache: false }),

  // P2 — Cost Centers
  getCostCenters: (params = {}) => httpClient.get(`${BASE_URL}/cost-centers`, { params, cache: false }),
  createCostCenter: (data) => httpClient.post(`${BASE_URL}/cost-centers`, data),
  updateCostCenter: (id, data) => httpClient.put(`${BASE_URL}/cost-centers/${id}`, data),
  deleteCostCenter: (id) => httpClient.delete(`${BASE_URL}/cost-centers/${id}`),

  // P2 — Budgets
  getBudgets: (params = {}) => httpClient.get(`${BASE_URL}/budgets`, { params, cache: false }),
  upsertBudget: (data) => httpClient.post(`${BASE_URL}/budgets`, data),
  deleteBudget: (id) => httpClient.delete(`${BASE_URL}/budgets/${id}`),
  getBudgetVariance: (params) => httpClient.get(`${BASE_URL}/budgets/variance`, { params, cache: false }),

  // P2 — Recurring Journals
  getRecurring: (params = {}) => httpClient.get(`${BASE_URL}/recurring`, { params, cache: false }),
  createRecurring: (data) => httpClient.post(`${BASE_URL}/recurring`, data),
  updateRecurring: (id, data) => httpClient.put(`${BASE_URL}/recurring/${id}`, data),
  deleteRecurring: (id) => httpClient.delete(`${BASE_URL}/recurring/${id}`),

  // P2 — Fixed Assets
  getAssets: (params = {}) => httpClient.get(`${BASE_URL}/assets`, { params }),
  createAsset: (data) => httpClient.post(`${BASE_URL}/assets`, data),
  updateAsset: (id, data) => httpClient.put(`${BASE_URL}/assets/${id}`, data),
  revalueAsset: (id, data) => httpClient.post(`${BASE_URL}/assets/${id}/revalue`, data),
  runDepreciation: (data) => httpClient.post(`${BASE_URL}/assets/depreciation`, data),
  disposeAsset: (id, data) => httpClient.post(`${BASE_URL}/assets/${id}/dispose`, data),

  // Opname aset tetap (peralatan kantor) + rekonsiliasi 3 lapis.
  getAssetOpnameSessions: (params) => httpClient.get(`${BASE_URL}/assets/opname`, { params }),
  getAssetOpname: (id) => httpClient.get(`${BASE_URL}/assets/opname/${id}`),
  createAssetOpname: (data) => httpClient.post(`${BASE_URL}/assets/opname`, data),
  enterAssetOpnameCounts: (id, data) => httpClient.post(`${BASE_URL}/assets/opname/${id}/count`, data),
  verifyAssetOpname: (id, data = {}) => httpClient.post(`${BASE_URL}/assets/opname/${id}/verify`, data),
  decideAssetOpnameLine: (id, data) => httpClient.post(`${BASE_URL}/assets/opname/${id}/decide`, data),
  approveAssetOpname: (id, data = {}) => httpClient.post(`${BASE_URL}/assets/opname/${id}/approve`, data),

  // Opname perlengkapan (kartu stok berbasis qty)
  getSuppliesItems: (params) => httpClient.get(`${BASE_URL}/supplies/items`, { params }),
  createSuppliesItem: (data) => httpClient.post(`${BASE_URL}/supplies/items`, data),
  updateSuppliesItem: (id, data) => httpClient.put(`${BASE_URL}/supplies/items/${id}`, data),
  getSuppliesOpnameSessions: (params) => httpClient.get(`${BASE_URL}/supplies/opname`, { params }),
  getSuppliesOpname: (id) => httpClient.get(`${BASE_URL}/supplies/opname/${id}`),
  createSuppliesOpname: (data) => httpClient.post(`${BASE_URL}/supplies/opname`, data),
  enterSuppliesOpnameCounts: (id, data) => httpClient.post(`${BASE_URL}/supplies/opname/${id}/count`, data),
  verifySuppliesOpname: (id, data = {}) => httpClient.post(`${BASE_URL}/supplies/opname/${id}/verify`, data),
  approveSuppliesOpname: (id, data = {}) => httpClient.post(`${BASE_URL}/supplies/opname/${id}/approve`, data),
  getSuppliesStockCard: (params) => httpClient.get(`${BASE_URL}/supplies/stock-card`, { params }),
  getSuppliesReconciliation: (params) => httpClient.get(`${BASE_URL}/supplies/reconciliation`, { params }),
  getSuppliesDisclosure: (params) => httpClient.get(`${BASE_URL}/supplies/disclosure`, { params }),
  writeDownSuppliesItem: (id, data) => httpClient.post(`${BASE_URL}/supplies/items/${id}/write-down`, data),
  getInventoryNrvItems: (params) => httpClient.get(`${BASE_URL}/inventory-nrv/items`, { params }),
  getInventoryNrvAssessments: (params) => httpClient.get(`${BASE_URL}/inventory-nrv/assessments`, { params }),
  saveInventoryNrvAssessment: (data) => httpClient.post(`${BASE_URL}/inventory-nrv/assessments`, data),
  approveInventoryNrvAssessment: (id) => httpClient.post(`${BASE_URL}/inventory-nrv/assessments/${id}/approve`),
  getAssetReconciliation: (params) => httpClient.get(`${BASE_URL}/assets/reconciliation`, { params }),

  // P2 — Tax Rules
  getTaxRules: (params = {}) => httpClient.get(`${BASE_URL}/tax-rules`, { params, cache: false }),
  createTaxRule: (data) => httpClient.post(`${BASE_URL}/tax-rules`, data),
  deleteTaxRule: (id) => httpClient.delete(`${BASE_URL}/tax-rules/${id}`),
  calculateTax: (params) => httpClient.get(`${BASE_URL}/tax-rules/calculate`, { params }),

  // P2 — Allocations
  getAllocations: (params = {}) => httpClient.get(`${BASE_URL}/allocations`, { params, cache: false }),
  createAllocation: (data) => httpClient.post(`${BASE_URL}/allocations`, data),
  deleteAllocation: (id) => httpClient.delete(`${BASE_URL}/allocations/${id}`),
  runAllocation: (id, data) => httpClient.post(`${BASE_URL}/allocations/${id}/run`, data),

  // P2 — Consolidation
  getConsolidatedTrialBalance: (params) => httpClient.get(`${BASE_URL}/consolidation/trial-balance`, { params, cache: false }),
  getConsolidatedBalanceSheet: (params) => httpClient.get(`${BASE_URL}/consolidation/balance-sheet`, { params, cache: false }),
  getPrepaidRetributions: (params = {}) => httpClient.get(`${BASE_URL}/prepaid-retribution`, { params }),
  getPrepaidRetribution: (id) => httpClient.get(`${BASE_URL}/prepaid-retribution/${id}`),
  postPrepaidRetribution: (id, period) => httpClient.post(`${BASE_URL}/prepaid-retribution/${id}/period/${period}/post`),
};

export default accountingService;

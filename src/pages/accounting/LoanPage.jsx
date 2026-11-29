import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Plus, RefreshCw, Landmark, Wallet, CalendarClock, MoreVertical,
  Eye, Pencil, Send, CheckCircle2, CreditCard, Ban, Search, X,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronUp, ChevronDown, RotateCcw,
} from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency as fmt } from '../../utils/currency';
import LoanDetailModal from './LoanDetailModal';
import LoanPaymentModal from './LoanPaymentModal';

const todayLocal = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
};

const STATUS_META = {
  draft: { label: 'Draft', className: 'bg-slate-100 text-slate-700' },
  submitted: { label: 'Diajukan', className: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Aktif', className: 'bg-green-100 text-green-700' },
  paid: { label: 'Lunas', className: 'bg-blue-100 text-blue-700' },
  void: { label: 'Batal', className: 'bg-red-100 text-red-700' },
};

const JENIS_LABEL = {
  pinjaman_bank: 'Pinjaman Bank Jangka Pendek',
  pinjaman_panjang: 'Pinjaman Bank Jangka Panjang',
  utang_lain: 'Utang Lain-lain / Pemilik',
  cerukan: 'Cerukan Bank',
};
const jenisLabel = (jenis) => JENIS_LABEL[jenis] || jenis || '-';

const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || { label: status, className: 'bg-slate-100 text-slate-700' };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${meta.className}`}>{meta.label}</span>;
};

const SortableTh = ({ label, column, sortBy, sortDir, onSort, align = 'left' }) => {
  const active = sortBy === column;
  return (
    <th className={`p-3 ${align === 'right' ? 'text-right' : ''}`}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex items-center gap-1 uppercase tracking-wide transition hover:text-slate-900 ${active ? 'text-slate-900' : 'text-slate-600'}`}
      >
        {label}
        {active && (sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
      </button>
    </th>
  );
};

const LoanActionMenu = ({ loan, anchorRef, onClose, onDetail, onEdit, onSubmit, onApprove, onPay, onVoid }) => {
  const menuRef = useRef(null);
  const [style, setStyle] = useState(null);

  useLayoutEffect(() => {
    const updatePosition = () => {
      if (!anchorRef?.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      const menuWidth = 224;
      const menuHeight = menuRef.current?.offsetHeight || 260;
      const gap = 6;
      let left = rect.right - menuWidth;
      let top = rect.bottom + gap;

      left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));
      if (top + menuHeight > window.innerHeight - 8) {
        top = Math.max(8, rect.top - menuHeight - gap);
      }

      setStyle({ position: 'fixed', left, top, zIndex: 9999 });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target) && anchorRef.current && !anchorRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [anchorRef, onClose]);

  if (!style) return null;

  const actions = [
    { key: 'detail', label: 'Lihat Detail', icon: Eye, onClick: onDetail, show: true, color: 'text-blue-700', bg: 'bg-blue-50' },
    { key: 'edit', label: 'Edit Pinjaman', icon: Pencil, onClick: onEdit, show: loan.status === 'draft', color: 'text-indigo-700', bg: 'bg-indigo-50' },
    { key: 'submit', label: 'Ajukan Approval', icon: Send, onClick: onSubmit, show: loan.status === 'draft', color: 'text-amber-700', bg: 'bg-amber-50' },
    { key: 'approve', label: 'Setujui & Posting', icon: CheckCircle2, onClick: onApprove, show: loan.status === 'submitted', color: 'text-green-700', bg: 'bg-green-50' },
    { key: 'pay', label: 'Pembayaran', icon: CreditCard, onClick: onPay, show: loan.status === 'approved', color: 'text-blue-700', bg: 'bg-blue-50' },
    { key: 'void', label: 'Batalkan', icon: Ban, onClick: onVoid, show: loan.status === 'approved', color: 'text-red-700', bg: 'bg-red-50' },
  ].filter((action) => action.show);

  return createPortal(
    <div ref={menuRef} style={style} role="menu" aria-label="Menu aksi pinjaman" className="w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
      <div className="border-b border-slate-100 bg-slate-50 px-3 py-2">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">{loan.no_perjanjian || loan.kreditur}</p>
      </div>
      <div className="p-1.5">
        {actions.map(({ key, label, icon: Icon, onClick, color, bg }) => (
          <button
            key={key}
            type="button"
            role="menuitem"
            onClick={() => { onClose(); onClick?.(loan); }}
            className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${bg} ${color}`}><Icon className="h-3.5 w-3.5" /></span>
            {label}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
};

const LoanActionButton = ({ loan, isOpen, onToggle, onClose, ...handlers }) => {
  const buttonRef = useRef(null);
  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={(event) => { event.stopPropagation(); onToggle(loan.id); }}
        className={`rounded-lg border p-2 shadow-sm transition ${isOpen ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
        aria-label={`Menu aksi ${loan.no_perjanjian || loan.kreditur}`}
        aria-expanded={isOpen}
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {isOpen && <LoanActionMenu loan={loan} anchorRef={buttonRef} onClose={onClose} {...handlers} />}
    </div>
  );
};

export default function LoanPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [settingId, setSettingId] = useState('');
  const [data, setData] = useState({ items: [], total_pokok: 0, total_outstanding: 0, next_due: null });
  const [meta, setMeta] = useState({ current_page: 1, per_page: 10, last_page: 1, total: 0, from: 0, to: 0 });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('tanggal_mulai');
  const [sortDir, setSortDir] = useState('desc');
  const [statusFilter, setStatusFilter] = useState('');
  const [jenisFilter, setJenisFilter] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loanOptions, setLoanOptions] = useState(null);
  const [aging, setAging] = useState(null);
  const [tab, setTab] = useState('loans');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [payLoan, setPayLoan] = useState(null);
  const loadingRef = useRef(false);
  const requestRef = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const [sr] = await Promise.all([accountingService.getSettings()]);
        const settingList = sr?.data ?? [];
        if (settingList.length) setSettingId(String(settingList[0].id));
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Gagal memuat master akuntansi.');
      }
    })();
  }, []);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!settingId) return;
    if (silent && loadingRef.current) return;

    const requestId = ++requestRef.current;
    loadingRef.current = true;
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setRefreshing(false);
    }
    if (!silent) setError('');
    try {
      const params = {
        setting_id: Number(settingId),
        page,
        per_page: perPage,
        sort_by: sortBy,
        sort_dir: sortDir,
      };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (jenisFilter) params.jenis = jenisFilter;

       const r = await accountingService.getLoans(params);
      if (requestId !== requestRef.current) return;
      const payload = r?.data ?? {};
      const items = payload.items ?? [];
      const payloadMeta = payload.meta ?? {
        current_page: page,
        per_page: perPage,
        total: items.length,
        last_page: 1,
        from: items.length ? 1 : 0,
        to: items.length,
      };

      setData({
        items,
        total_pokok: Number(payload.total_pokok || 0),
        total_outstanding: Number(payload.total_outstanding || 0),
        next_due: payload.next_due ?? items.find((l) => l.next_due)?.next_due ?? null,
      });
      setMeta(payloadMeta);
      if (!silent) setOpenMenuId(null);
      setLastUpdated(new Date());
      if (payloadMeta.current_page && payloadMeta.current_page !== page) {
        setPage(payloadMeta.current_page);
      }
    } catch (e) {
      if (!silent && requestId === requestRef.current) {
        setError(e?.response?.data?.message || e.message || 'Gagal memuat pinjaman.');
      }
    } finally {
      if (silent || requestId === requestRef.current) setRefreshing(false);
      if (requestId === requestRef.current) {
        loadingRef.current = false;
        if (!silent) setLoading(false);
      }
    }
  }, [settingId, page, perPage, search, sortBy, sortDir, statusFilter, jenisFilter]);

  const loadAging = useCallback(async () => {
    if (!settingId) return;
    try {
      const r = await accountingService.getLoanAging({ setting_id: Number(settingId), as_of: todayLocal() });
      setAging(r?.data ?? null);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal memuat aging pinjaman.');
    }
  }, [settingId]);

  const loadOptions = useCallback(async () => {
    if (!settingId) return;
    try {
      const r = await accountingService.getLoanOptions({ setting_id: Number(settingId) });
      setLoanOptions(r?.data ?? null);
    } catch {
      setLoanOptions(null);
    }
  }, [settingId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadOptions(); }, [loadOptions]);
  useEffect(() => { if (tab === 'aging') loadAging(); }, [tab, loadAging]);

  // Auto-refresh ringan: hanya saat tab daftar aktif dan browser terlihat.
  useEffect(() => {
    if (!settingId || tab !== 'loans' || !autoRefresh) return undefined;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') load({ silent: true });
    }, 10000);

    return () => window.clearInterval(interval);
  }, [settingId, tab, autoRefresh, load]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const refresh = () => {
      if (document.visibilityState === 'visible') load({ silent: true });
    };
    const onVisibility = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load, autoRefresh]);
  useEffect(() => {
    if (location.state?.saved) {
      const nomor = location.state?.no_perjanjian;
      setSuccess(location.state?.warning || `Pinjaman${nomor ? ` ${nomor}` : ''} berhasil disimpan.`);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const runAction = async (fn, message) => {
    setError('');
    setSuccess('');
    setOpenMenuId(null);
    try {
      await fn();
      setSuccess(message);
       await load({ silent: true });
      if (tab === 'aging') await loadAging();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Aksi gagal.');
    }
  };

  const handleSubmit = (loan) => runAction(() => accountingService.submitLoan(loan.id), 'Pinjaman diajukan.');
  const handleApprove = (loan) => runAction(() => accountingService.approveLoan(loan.id), 'Pinjaman disetujui dan jurnal pencairan diposting.');
  const handleVoid = (loan) => {
    const reason = window.prompt('Alasan pembatalan pinjaman:');
    if (!reason) return;
    runAction(() => accountingService.voidLoan(loan.id, { reason }), 'Pinjaman dibatalkan.');
  };

  const openCreate = () => navigate(`/akuntansi/pinjaman/tambah?setting_id=${settingId}`);
  const openEdit = (loan) => navigate(`/akuntansi/pinjaman/edit/${loan.id}?setting_id=${settingId}`);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatusFilter('');
    setJenisFilter('');
    setPage(1);
  };

  const toggleSort = (column) => {
    setPage(1);
    if (sortBy === column) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
  };

  const changePerPage = (value) => {
    setPerPage(Number(value));
    setPage(1);
  };

  const goToPage = (nextPage) => {
    setOpenMenuId(null);
    setPage(Math.max(1, Math.min(Number(nextPage), meta.last_page || 1)));
  };

  const hasFilter = Boolean(search || statusFilter || jenisFilter);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden bg-slate-50 p-3 text-slate-900 md:p-4">
      <header className="flex shrink-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Pinjaman &amp; Cerukan Bank</h1>
            <p className="mt-0.5 text-sm text-slate-500">Pencairan, jadwal angsuran, pembayaran, approval, dan rekonsiliasi GL 2130.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600" title="Refresh otomatis setiap 10 detik">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Auto 10s
          </label>
          {lastUpdated && (
            <span className="hidden text-[11px] text-slate-400 xl:inline">
              Update {lastUpdated.toLocaleTimeString('id-ID', { hour12: false })}
            </span>
          )}
          <button type="button" onClick={() => load()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${loading || refreshing ? 'animate-spin' : ''}`} /> Muat
          </button>
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700">
            <Plus className="h-4 w-4" /> Tambah Pinjaman
          </button>
        </div>
      </header>

      {error && <div className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
      {success && <div className="shrink-0 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">{success}</div>}

      <div className="grid shrink-0 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Wallet className="h-4 w-4" /></span> Total Pokok</div>
          <div className="mt-2 text-xl font-semibold">{fmt(data.total_pokok)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Landmark className="h-4 w-4" /></span> Sisa Pinjaman</div>
          <div className="mt-2 text-xl font-semibold">{fmt(data.total_outstanding)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><CalendarClock className="h-4 w-4" /></span> Jatuh Tempo Berikutnya</div>
          <div className="mt-2 text-xl font-semibold">{data.next_due || '-'}</div>
        </div>
      </div>

      <div className="flex w-fit shrink-0 gap-1 rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-sm">
        {[['loans', 'Daftar Pinjaman'], ['aging', 'Aging & Rekonsiliasi']].map(([key, label]) => (
          <button key={key} type="button" onClick={() => { setTab(key); setOpenMenuId(null); }} className={`rounded-lg px-4 py-2 font-medium transition ${tab === key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'aging' ? (
        <div className="min-h-0 flex-1 space-y-3 overflow-auto pr-1">
          {aging ? (
            <>
              <div className={`rounded-lg border px-4 py-3 text-sm ${aging.is_reconciled ? 'border-green-200 bg-green-50 text-green-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                {aging.is_reconciled ? 'Outstanding pinjaman cocok dengan saldo GL 2130.' : `Selisih ${fmt(aging.difference)} antara outstanding dan GL 2130.`}
                <span className="ml-2 text-xs">GL: {fmt(aging.gl_balance)} • Outstanding: {fmt(aging.total_outstanding)} • per {aging.as_of}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-5">
                {[['current', 'Belum Jatuh Tempo'], ['1_30', '1-30 hari'], ['31_60', '31-60 hari'], ['61_90', '61-90 hari'], ['over_90', '> 90 hari']].map(([key, label]) => (
                  <div key={key} className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="mt-1 font-semibold">{fmt(aging.buckets?.[key])}</div>
                  </div>
                ))}
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase text-slate-600">
                    <tr><th className="p-3">Kreditur</th><th className="p-3">Jenis</th><th className="p-3 text-right">Outstanding</th><th className="p-3 text-right">Overdue</th><th className="p-3">Jatuh Tempo</th></tr>
                  </thead>
                  <tbody>
                    {aging.loans?.length ? aging.loans.map((row) => (
                      <tr key={row.id} className="border-t border-slate-100">
                        <td className="p-3">{row.kreditur}</td>
                        <td className="p-3 capitalize">{row.jenis?.replace('_', ' ')}</td>
                        <td className="p-3 text-right">{fmt(row.outstanding_pokok)}</td>
                        <td className="p-3 text-right">{fmt(row.overdue_total)}</td>
                        <td className="p-3">{row.next_due || '-'}</td>
                      </tr>
                    )) : <tr><td colSpan={5} className="p-6 text-center text-slate-400">Tidak ada pinjaman aktif.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          ) : <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">Memuat aging...</div>}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3">
            <form onSubmit={submitSearch} className="flex min-w-[260px] flex-1 items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari kreditur, no. perjanjian, catatan..."
                  aria-label="Cari pinjaman"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                {searchInput && (
                  <button type="button" onClick={() => { setSearchInput(''); if (search) { setSearch(''); setPage(1); } }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Hapus pencarian">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button type="submit" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800">
                <Search className="h-3.5 w-3.5" /> Cari
              </button>
            </form>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              aria-label="Filter status"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Semua status</option>
              <option value="draft">Draft</option>
              <option value="submitted">Diajukan</option>
              <option value="approved">Aktif</option>
              <option value="paid">Lunas</option>
              <option value="void">Batal</option>
            </select>
            <select
              value={jenisFilter}
              onChange={(e) => { setJenisFilter(e.target.value); setPage(1); }}
              aria-label="Filter jenis"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Semua jenis</option>
              <option value="pinjaman_bank">Pinjaman Bank Jangka Pendek</option>
              <option value="pinjaman_panjang">Pinjaman Bank Jangka Panjang</option>
              <option value="utang_lain">Utang Lain-lain / Pemilik</option>
              <option value="cerukan">Cerukan</option>
            </select>
            {hasFilter && (
              <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <SortableTh label="Kreditur" column="kreditur" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                  <SortableTh label="Jenis" column="jenis" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                  <SortableTh label="Tanggal" column="tanggal_mulai" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                  <SortableTh label="Pokok" column="pokok" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} align="right" />
                  <th className="p-3 text-right">Sisa</th>
                  <SortableTh label="Tenor" column="tenor_bulan" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                  <SortableTh label="Status" column="status" sortBy={sortBy} sortDir={sortDir} onSort={toggleSort} />
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? <tr><td colSpan={8} className="p-10 text-center text-slate-400">Memuat data...</td></tr>
                  : data.items.length ? data.items.map((loan) => (
                    <tr key={loan.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                      <td className="p-3">
                        <div className="font-medium">{loan.kreditur}</div>
                        <div className="text-xs text-slate-500">{loan.no_perjanjian || '-'}</div>
                      </td>
                      <td className="p-3 capitalize">{jenisLabel(loan.jenis)}</td>
                      <td className="p-3">{loan.tanggal_mulai}</td>
                      <td className="p-3 text-right tabular-nums">{fmt(loan.pokok)}</td>
                      <td className="p-3 text-right font-semibold tabular-nums">{fmt(loan.outstanding_pokok)}</td>
                      <td className="p-3">{loan.tenor_bulan ? `${loan.tenor_bulan} bln` : '-'}</td>
                      <td className="p-3"><StatusBadge status={loan.status} /></td>
                      <td className="p-3 text-center">
                        <LoanActionButton
                          loan={loan}
                          isOpen={openMenuId === loan.id}
                          onToggle={(id) => setOpenMenuId((current) => (current === id ? null : id))}
                          onClose={() => setOpenMenuId(null)}
                          onDetail={() => setDetailId(loan.id)}
                          onEdit={() => openEdit(loan)}
                          onSubmit={() => handleSubmit(loan)}
                          onApprove={() => handleApprove(loan)}
                          onPay={() => setPayLoan(loan)}
                          onVoid={() => handleVoid(loan)}
                        />
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-400">
                        {hasFilter ? 'Tidak ada pinjaman yang cocok dengan filter.' : 'Belum ada pinjaman. Klik “Tambah Pinjaman”.'}
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>

          <div className="flex shrink-0 flex-col gap-2 border-t border-slate-200 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>Baris</span>
              <select value={perPage} onChange={(e) => changePerPage(e.target.value)} className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100" aria-label="Jumlah baris">
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span>
                Menampilkan <span className="font-semibold text-slate-800">{meta.from}-{meta.to}</span> dari <span className="font-semibold text-slate-800">{meta.total}</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => goToPage(1)} disabled={loading || meta.current_page <= 1} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40" title="Halaman pertama" aria-label="Halaman pertama">
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => goToPage(meta.current_page - 1)} disabled={loading || meta.current_page <= 1} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40" title="Sebelumnya" aria-label="Halaman sebelumnya">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-medium tabular-nums text-slate-700">Hal {meta.current_page} / {meta.last_page}</span>
              <button type="button" onClick={() => goToPage(meta.current_page + 1)} disabled={loading || meta.current_page >= meta.last_page} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40" title="Berikutnya" aria-label="Halaman berikutnya">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => goToPage(meta.last_page)} disabled={loading || meta.current_page >= meta.last_page} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40" title="Halaman terakhir" aria-label="Halaman terakhir">
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {detailId && (
        <LoanDetailModal
          loanId={detailId}
          onClose={() => setDetailId(null)}
           onChanged={async () => { await load({ silent: true }); if (tab === 'aging') await loadAging(); }}
        />
      )}

      {payLoan && (
        <LoanPaymentModal
          loan={payLoan}
          options={loanOptions}
          onClose={() => setPayLoan(null)}
          onSaved={async () => { setPayLoan(null); setSuccess('Pembayaran pinjaman berhasil diposting.'); await load({ silent: true }); if (tab === 'aging') await loadAging(); }}
        />
      )}
    </div>
  );
}

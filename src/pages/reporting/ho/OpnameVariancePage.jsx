import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardList, Download, Loader2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';

import useDocumentTitle from '../../../hooks/useDocumentTitle';
import opnameVarianceService from '../../../services/opnameVarianceService';

const formatNumber = (v, dec = 3) => Number(v || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: dec });

const formatRupiah = (v) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(v) || 0);

const formatSignedQty = (v) => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '-';
  if (n === 0) return '0';
  return `${n > 0 ? '+' : '−'}${formatNumber(Math.abs(n))}`;
};

const formatDate = (value) => (value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${String(value).slice(0, 10)}T00:00:00`))
  : '-');

const STATUS_LABEL = {
  COUNTING: 'Counting',
  VERIFIED: 'Terverifikasi',
  APPROVED: 'Disetujui',
  POSTED: 'Disetujui (legacy)',
  LEGACY: 'Legacy (arsip)',
  CANCELLED: 'Dibatalkan',
};

const STATUS_BADGE = {
  COUNTING: 'bg-amber-50 text-amber-700',
  VERIFIED: 'bg-sky-50 text-sky-700',
  APPROVED: 'bg-emerald-50 text-emerald-700',
  POSTED: 'bg-emerald-50 text-emerald-700',
  LEGACY: 'bg-slate-200 text-slate-600',
  CANCELLED: 'bg-slate-200 text-slate-600',
};

const TIPE_LABEL = {
  FEEDMIL: 'Feedmil',
  OVK: 'OVK',
  BONING: 'Boning',
  KULIT: 'Kulit',
  KONSENTRAT: 'Konsentrat',
  KARKAS: 'Karkas',
  TERNAK: 'Ternak',
  TERNAK_KANDANG: 'Ternak (kandang)',
};

const today = new Date();
const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
const toDateInput = (d) => d.toISOString().slice(0, 10);

export default function OpnameVariancePage() {
  useDocumentTitle('Laporan Variance Opname');

  const [filters, setFilters] = useState({
    start_date: toDateInput(firstOfMonth),
    end_date: toDateInput(today),
    tipe_stok: 'ALL',
    status: 'ALL',
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [data, setData] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');

    const res = await opnameVarianceService.getData({ ...appliedFilters, page, per_page: perPage });

    setLoading(false);

    if (res.success) {
      setData(res.data);
      setSummary(res.summary || {});
      setPagination(res.pagination);
    } else {
      setError(res.message);
      setData([]);
    }
  }, [appliedFilters, page, perPage]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const applyFilters = () => {
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const resetFilters = () => {
    const next = { start_date: toDateInput(firstOfMonth), end_date: toDateInput(today), tipe_stok: 'ALL', status: 'ALL' };
    setFilters(next);
    setAppliedFilters(next);
    setPage(1);
  };

  const exportCsv = async () => {
    setExporting(true);
    setError('');

    try {
      const blob = await opnameVarianceService.downloadCsv(appliedFilters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      try {
        link.href = url;
        link.download = `opname-variance-${toDateInput(new Date())}.csv`;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (err) {
      setError(err?.message || 'Gagal mengunduh CSV');
    } finally {
      setExporting(false);
    }
  };

  const cards = useMemo(() => ([
    { label: 'Total Sesi', value: formatNumber(summary.total_sesi, 0), tone: 'text-slate-900', icon: ClipboardList, bg: 'bg-slate-100 text-slate-600' },
    { label: 'Sesi Surplus', value: formatNumber(summary.sesi_surplus, 0), tone: 'text-emerald-700', icon: TrendingUp, bg: 'bg-emerald-100 text-emerald-700' },
    { label: 'Sesi Minus', value: formatNumber(summary.sesi_minus, 0), tone: 'text-red-600', icon: TrendingDown, bg: 'bg-red-100 text-red-600' },
    { label: 'Total |Selisih|', value: `${formatNumber(summary.qty_selisih)} kg`, tone: 'text-slate-900', icon: ClipboardList, bg: 'bg-blue-100 text-blue-700' },
    { label: 'Nilai Surplus', value: formatRupiah(summary.nilai_surplus), tone: 'text-emerald-700', icon: TrendingUp, bg: 'bg-emerald-100 text-emerald-700' },
    { label: 'Nilai Minus', value: formatRupiah(summary.nilai_minus), tone: 'text-red-600', icon: TrendingDown, bg: 'bg-red-100 text-red-600' },
  ]), [summary]);

  const netValue = Number(summary.nilai_net || 0);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <ClipboardList className="h-6 w-6 text-emerald-600" />
              Laporan Variance Opname
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Rekap selisih stok sistem vs fisik dari sesi opname full-count, lengkap dengan nilai & jejak audit.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
            >
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export CSV
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-1 flex items-center gap-2">
                <span className={`rounded-lg p-1.5 ${card.bg}`}><card.icon className="h-3.5 w-3.5" /></span>
                <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{card.label}</span>
              </div>
              <p className={`text-lg font-bold ${card.tone}`}>{card.value}</p>
            </div>
          ))}
        </div>

        <div className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
          netValue < 0 ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}>
          Nilai Net Variance: {formatRupiah(netValue)} {netValue < 0 ? '(kekurangan)' : '(surplus)'}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Dari tanggal</label>
              <input type="date" value={filters.start_date} onChange={(e) => setFilters((p) => ({ ...p, start_date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Sampai tanggal</label>
              <input type="date" value={filters.end_date} onChange={(e) => setFilters((p) => ({ ...p, end_date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Tipe stok</label>
              <select value={filters.tipe_stok} onChange={(e) => setFilters((p) => ({ ...p, tipe_stok: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="ALL">Semua tipe</option>
                <option value="FEEDMIL">Feedmil</option>
                <option value="OVK">OVK</option>
                <option value="BONING">Boning</option>
                <option value="KULIT">Kulit</option>
                <option value="KONSENTRAT">Konsentrat</option>
                <option value="KARKAS">Karkas</option>
                <option value="TERNAK">Ternak</option>
                <option value="TERNAK_KANDANG">Ternak (kandang)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
              <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="ALL">Semua (efektif)</option>
                <option value="COUNTING">Counting</option>
                <option value="VERIFIED">Terverifikasi</option>
                <option value="APPROVED">Disetujui</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button onClick={applyFilters} className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Terapkan</button>
              <button onClick={resetFilters} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Reset</button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  {['Tanggal', 'Kode Sesi', 'Tipe', 'Item', 'Stok Sistem', 'Stok Fisik', 'Selisih', 'Nilai', 'Status', 'Petugas / Pemeriksa', 'Alasan'].map((label) => (
                    <th key={label} className="px-3 py-3 font-semibold">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((row) => {
                  const selisih = Number(row.selisih ?? 0);

                  return (
                    <tr key={row.pubid || row.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatDate(row.tanggal_opname)}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-600">{row.kode_sesi || '-'}</td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-slate-700">{TIPE_LABEL[row.tipe_stok] || row.tipe_stok}</span>
                          {row.stock_scope && <span className="text-[10px] text-slate-400">scope {row.stock_scope}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">{row.item_name || '-'}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{formatNumber(row.qty_sistem)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{formatNumber(row.qty_fisik)}</td>
                      <td className={`whitespace-nowrap px-3 py-3 text-right font-semibold ${
                        Math.abs(selisih) < 0.001 ? 'text-slate-500' : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}>
                        {formatSignedQty(selisih)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{formatRupiah(row.nilai_penyesuaian)}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[row.status] || 'bg-slate-100 text-slate-600'}`}>
                          {STATUS_LABEL[row.status] || row.status || '-'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        <div>{row.petugas_name || '-'}</div>
                        <div className="text-slate-400">{row.pemeriksa_name ? `Pemeriksa: ${row.pemeriksa_name}` : 'Belum diverifikasi'}</div>
                      </td>
                      <td className="max-w-[240px] px-3 py-3 text-slate-600">{row.alasan || '-'}</td>
                    </tr>
                  );
                })}
                {!loading && data.length === 0 && (
                  <tr>
                    <td colSpan="11" className="px-4 py-12 text-center text-slate-500">Belum ada sesi opname pada filter ini.</td>
                  </tr>
                )}
              </tbody>
            </table>
            {loading && (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat laporan...
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-slate-600">
              <span>Total {pagination.total || 0} sesi</span>
              <select
                value={perPage}
                onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs"
              >
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} / hal</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button disabled={loading || pagination.current_page <= 1} onClick={() => setPage(pagination.current_page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button>
              <span className="text-slate-600">{pagination.current_page || 1} / {pagination.last_page || 1}</span>
              <button disabled={loading || pagination.current_page >= pagination.last_page} onClick={() => setPage(pagination.current_page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Berikutnya</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';

import PersediaanHasilPotongService from '../../../../../services/persediaanHasilPotongService';

const formatWeight = (v) => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(n);
};

const formatSigned = (v) => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '-';
  if (n === 0) return '0';
  return `${n > 0 ? '+' : '−'}${formatWeight(Math.abs(n))}`;
};

const tone = (n) => (n > 0 ? 'text-emerald-700' : n < 0 ? 'text-red-600' : 'text-slate-500');

/**
 * Tab Karkas: daftar baris potong karkas per item (per sapi).
 * Sumber stok: tr_potong_sapi_rph_detail (id_jenis_potong = 2).
 *
 * Opname & kartu stok karkas dinonaktifkan sementara, jadi tab ini read-only.
 */
const KarkasTab = ({ refreshKey = 0 }) => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');

    const res = await PersediaanHasilPotongService.karkasOpnameItems({
      start: (page - 1) * perPage,
      length: perPage,
      search: search || undefined,
    });

    setLoading(false);

    if (res.success) {
      setRows(res.data || []);
      setTotal(res.recordsFiltered || res.recordsTotal || 0);
    } else {
      setRows([]);
      setTotal(0);
      setError(res.message || 'Gagal memuat data karkas');
    }
  }, [page, perPage, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-700">Sisa Karkas per Sapi</h3>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{total} baris</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  setSearch(searchInput.trim());
                }
              }}
              placeholder="Cari eartag / item karkas..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm sm:w-64"
            />
          </div>
          <button
            onClick={() => { setPage(1); setSearch(searchInput.trim()); }}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Cari
          </button>
          <button
            onClick={() => { fetchData(); }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            aria-label="Muat ulang karkas"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                {['Eartag', 'Sapi', 'Bobot Sapi', 'Terjual', 'Sisa Karkas', 'Selisih Stok'].map((label) => (
                  <th key={label} className={`px-3 py-3 font-semibold ${['Bobot Sapi', 'Terjual', 'Sisa Karkas', 'Selisih Stok'].includes(label) ? 'text-right' : 'text-left'}`}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const selisih = row.stok_selisih == null ? null : Number(row.stok_selisih);

                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-700">{row.eartag}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900">{row.item_name}</div>
                      <div className="text-[11px] text-slate-400">{row.klasifikasi || 'Sapi'}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-slate-700">{formatWeight(row.bobot_sapi)} kg</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-rose-600">{formatWeight(row.terjual)} kg</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-emerald-700">{formatWeight(row.sisa)} kg</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {selisih == null ? (
                        <span className="text-xs text-slate-300">—</span>
                      ) : (
                        <span className={`text-sm font-semibold ${tone(selisih)}`}>{formatSigned(selisih)} kg</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-12 text-center text-slate-500">
                    Belum ada sapi dengan sisa karkas. Data mengikuti bobot sapi − karkas yang sudah terjual.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat karkas...
            </div>
          )}
        </div>


        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-slate-600">
            <span>{total} baris</span>
            <select
              value={perPage}
              onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs"
            >
              {[10, 15, 25, 50].map((n) => <option key={n} value={n}>{n} / hal</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button disabled={loading || page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button>
            <span className="text-slate-600">{page} / {totalPages}</span>
            <button disabled={loading || page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Berikutnya</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KarkasTab;


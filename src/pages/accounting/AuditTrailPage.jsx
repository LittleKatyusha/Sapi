import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const formatDateTime = (value) => (value ? new Date(value).toLocaleString('id-ID') : '-');
const formatJson = (value) => {
  if (!value) return '-';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

/**
 * API audit log memakai ApiController::sendResponse(), sehingga payload
 * aktual berbentuk { status, data: { data: [...], current_page, ... } }.
 * Test/legacy caller dapat mengirim { data: [...], current_page, ... }.
 */
const normalizeAuditLogResponse = (response) => {
  const payload = response?.data;
  const paginator = payload && !Array.isArray(payload) && Array.isArray(payload.data)
    ? payload
    : response;
  const rows = Array.isArray(payload)
    ? payload
    : (Array.isArray(paginator?.data) ? paginator.data : []);

  return { rows, meta: paginator ?? {} };
};

export default function AuditTrailPage() {
  const [filters, setFilters] = useState({
    action: '',
    model: '',
    user_id: '',
    tanggal_from: '',
    tanggal_to: '',
  });
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = async (nextPage = page) => {
    try {
      setLoading(true);
      setError('');
      const params = { ...filters, page: nextPage, per_page: 20 };
      Object.keys(params).forEach((key) => {
        if (params[key] === '' || params[key] === null) delete params[key];
      });
      if (params.user_id) params.user_id = Number(params.user_id);
      const response = await accountingService.getAuditLogs(params);
      const { rows, meta: paginator } = normalizeAuditLogResponse(response);
      setLogs(rows);
      setMeta({
        current_page: Number(paginator?.current_page || nextPage),
        last_page: Number(paginator?.last_page || 1),
        total: Number(paginator?.total || 0),
      });
      setPage(nextPage);
    } catch (exception) {
      setLogs([]);
      setError(exception?.message || 'Gagal memuat audit trail.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = (event) => {
    event.preventDefault();
    loadLogs(1);
  };

  const resetFilters = () => {
    setFilters({ action: '', model: '', user_id: '', tanggal_from: '', tanggal_to: '' });
    setTimeout(() => loadLogs(1), 0);
  };
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Audit Trail Akuntansi</h1>
        <p className="mt-1 text-sm text-gray-500">
          Jejak perubahan jurnal, aset, reklasifikasi, dan konfigurasi akunting. Data bersifat append-only.
        </p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <form onSubmit={applyFilters} className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-6">
        <label className="text-sm text-gray-700">
          Aksi
          <input value={filters.action} onChange={(event) => setFilters({ ...filters, action: event.target.value })}
            className="mt-1 w-full rounded-lg border p-2" placeholder="mis. coa_historical_reclassification" />
        </label>
        <label className="text-sm text-gray-700">
          Model
          <input value={filters.model} onChange={(event) => setFilters({ ...filters, model: event.target.value })}
            className="mt-1 w-full rounded-lg border p-2" placeholder="mis. App\\Models\\Accounting\\Journal" />
        </label>
        <label className="text-sm text-gray-700">
          User ID
          <input type="number" min="1" value={filters.user_id} onChange={(event) => setFilters({ ...filters, user_id: event.target.value })}
            className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <label className="text-sm text-gray-700">
          Dari
          <input type="date" value={filters.tanggal_from} onChange={(event) => setFilters({ ...filters, tanggal_from: event.target.value })}
            className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <label className="text-sm text-gray-700">
          Sampai
          <input type="date" value={filters.tanggal_to} onChange={(event) => setFilters({ ...filters, tanggal_to: event.target.value })}
            className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Memuat...' : 'Filter'}
          </button>
          <button type="button" onClick={resetFilters} className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
            Reset
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3 text-sm">
          <span className="font-semibold text-gray-800">Audit Log</span>
          <span className="text-gray-500">{meta.total} baris</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-white text-gray-600">
              <tr>
                <th className="p-3">Waktu</th>
                <th className="p-3">User</th>
                <th className="p-3">Aksi</th>
                <th className="p-3">Model</th>
                <th className="p-3">ID</th>
                <th className="p-3">Alasan / Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-gray-50/60">
                  <td className="whitespace-nowrap p-3 text-gray-600">{formatDateTime(log.created_at)}</td>
                  <td className="p-3 text-gray-700">{log.user_id ?? '-'}</td>
                  <td className="p-3 font-mono text-xs text-gray-800">{log.action || '-'}</td>
                  <td className="max-w-[220px] truncate p-3 text-xs text-gray-600" title={log.model || ''}>{log.model || '-'}</td>
                  <td className="p-3 text-xs text-gray-600">{log.model_id || '-'}</td>
                  <td className="p-3 text-gray-700">
                    {log.reason ? <div className="mb-1">{log.reason}</div> : null}
                    <details>
                      <summary className="cursor-pointer text-xs font-medium text-indigo-600">Lihat perubahan</summary>
                      <div className="mt-2 grid gap-2 lg:grid-cols-2">
                        <pre className="max-h-48 overflow-auto rounded bg-slate-50 p-2 text-[11px] text-slate-700">{formatJson(log.old_values)}</pre>
                        <pre className="max-h-48 overflow-auto rounded bg-emerald-50 p-2 text-[11px] text-emerald-800">{formatJson(log.new_values)}</pre>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400">Tidak ada audit log untuk filter ini.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-3 border-t bg-gray-50 px-4 py-3 text-sm">
          <button type="button" disabled={loading || page <= 1} onClick={() => loadLogs(page - 1)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50">Sebelumnya</button>
          <span className="text-gray-600">Halaman {meta.current_page} / {meta.last_page}</span>
          <button type="button" disabled={loading || page >= meta.last_page} onClick={() => loadLogs(page + 1)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50">Berikutnya</button>
        </div>
      </section>
    </div>
  );
}


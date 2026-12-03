import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCheck, ClipboardList, RefreshCw, ShieldCheck, X } from 'lucide-react';
import OpnameStokService from '../../../../services/opnameStokService';

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${value.slice(0, 10)}T00:00:00`))
  : '-';

const formatNumber = (value) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value || 0);

const formatRupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(value || 0);

const statusBadgeClass = (status) => ({
  COUNTING: 'bg-amber-50 text-amber-700',
  VERIFIED: 'bg-sky-50 text-sky-700',
  APPROVED: 'bg-emerald-50 text-emerald-700',
  POSTED: 'bg-emerald-50 text-emerald-700',
  LEGACY: 'bg-slate-200 text-slate-600',
  CANCELLED: 'bg-slate-200 text-slate-600',
}[status] || 'bg-slate-100 text-slate-600');

const statusLabel = (status) => ({
  COUNTING: 'Counting',
  VERIFIED: 'Terverifikasi',
  APPROVED: 'Disetujui',
  POSTED: 'Disetujui (legacy)',
  LEGACY: 'Legacy (arsip)',
  CANCELLED: 'Dibatalkan',
}[status] || status || '-');

const ACTION_CONFIG = {
  verify: {
    title: 'Verifikasi hasil hitung',
    message: 'Pastikan angka fisik sudah benar. Stok belum berubah pada langkah ini.',
    confirm: 'Verifikasi',
    color: 'bg-sky-600 hover:bg-sky-700',
    needsReason: false,
  },
  approve: {
    title: 'Setujui opname',
    message: 'Stok akan disesuaikan, kartu stok dicatat, dan jurnal INVENTORY_ADJUSTMENT dibuat.',
    confirm: 'Setujui & posting',
    color: 'bg-emerald-600 hover:bg-emerald-700',
    needsReason: false,
  },
  cancel: {
    title: 'Batalkan opname',
    message: 'Jika sudah disetujui, stok dibalik ke batch asal dan jurnal di-void. Dokumen tetap tersimpan sebagai CANCELLED.',
    confirm: 'Ya, batalkan',
    color: 'bg-red-600 hover:bg-red-700',
    needsReason: true,
  },
};

const HistoryOpnameModal = ({ isOpen, onClose, tipeStok, onChanged, item }) => {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const itemId = item?.id ?? null;
  const itemName = item?.NAME || item?.name || item?.item_name || '-';

  const fetchHistory = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const request = tipeStok === 'OVK' ? OpnameStokService.getOvkData : OpnameStokService.getFeedmilData;
      const params = { page, per_page: 15 };

      if (itemId) {
        params.id_item = itemId;
      }

      const response = await request(params, { cache: false });
      setRows(response?.data?.data || []);
      setPagination(response?.data?.pagination || { current_page: 1, last_page: 1, total: 0 });
    } catch (err) {
      setError(err?.response?.data?.data || err?.message || 'Gagal memuat riwayat opname');
    } finally {
      setLoading(false);
    }
  }, [tipeStok, itemId]);

  useEffect(() => {
    if (isOpen) fetchHistory();
  }, [isOpen, fetchHistory]);

  const openAction = (type, row) => {
    setPendingAction({ type, row });
    setReason('');
    setActionError('');
  };

  const closeAction = () => {
    if (submitting) return;
    setPendingAction(null);
    setReason('');
    setActionError('');
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;

    const { type, row } = pendingAction;
    const config = ACTION_CONFIG[type];
    const trimmed = reason.trim();

    if (config.needsReason && trimmed.length < 3) {
      setActionError('Alasan pembatalan wajib diisi (minimal 3 karakter).');
      return;
    }

    setSubmitting(true);
    setActionError('');

    try {
      const payload = { pid: row.pid };
      let response;

      if (type === 'cancel') {
        payload.alasan = trimmed;
        response = tipeStok === 'OVK'
          ? await OpnameStokService.cancelOvk(payload)
          : await OpnameStokService.cancelFeedmil(payload);
      } else if (type === 'verify') {
        response = tipeStok === 'OVK'
          ? await OpnameStokService.verifyOvk(payload)
          : await OpnameStokService.verifyFeedmil(payload);
      } else {
        response = tipeStok === 'OVK'
          ? await OpnameStokService.approveOvk(payload)
          : await OpnameStokService.approveFeedmil(payload);
      }

      if (response?.status === 'ok') {
        const journal = response?.data?.sys_acc_journal_id;
        const message = type === 'verify'
          ? 'Hasil hitung diverifikasi. Lanjutkan “Setujui” untuk mengubah stok & membuat jurnal.'
          : type === 'approve'
            ? `Disetujui. Stok disesuaikan ${formatNumber(row.selisih)} ${row.satuan || ''}${journal ? ` · jurnal #${journal}` : ''}. Daftar stok di belakang modal sudah diperbarui.`
            : 'Opname dibatalkan. Jika sebelumnya sudah disetujui, stok & jurnal sudah dibalik.';

        setSuccessMessage(message);
        setPendingAction(null);
        setReason('');
        await fetchHistory(pagination.current_page || 1);
        onChanged?.({ type, row, response });
        setTimeout(() => setSuccessMessage(''), 8000);
      } else {
        setActionError(response?.message || 'Aksi gagal diproses');
      }
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Aksi gagal diproses');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const config = pendingAction ? ACTION_CONFIG[pendingAction.type] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><ClipboardList className="h-5 w-5" /></span>
            <div>
              <h2 className="font-semibold text-slate-900">Riwayat Opname {tipeStok}</h2>
              <p className="text-xs text-slate-500">
                {item ? `Item: ${itemName}` : 'Hitung fisik → verifikasi → setujui. Jejak audit lengkap.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup riwayat"><X className="h-5 w-5" /></button>
        </header>

        {successMessage && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800">
            {successMessage}
          </div>
        )}

        {pendingAction && config && (
          <div className="space-y-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <p className="text-sm font-semibold text-slate-900">
              {config.title} — {pendingAction.row.item_name}
              {pendingAction.row.kode_sesi ? ` (${pendingAction.row.kode_sesi})` : ''}
            </p>
            <p className="text-xs text-slate-600">{config.message}</p>
            {config.needsReason && (
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Alasan pembatalan (wajib, min. 3 karakter)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            )}
            {actionError && <p className="text-xs text-red-700">{actionError}</p>}
            <div className="flex items-center gap-2">
              <button
                onClick={handleConfirm}
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50 ${config.color}`}
              >
                {pendingAction.type === 'cancel' && <Ban className="h-4 w-4" />}
                {pendingAction.type === 'verify' && <ShieldCheck className="h-4 w-4" />}
                {pendingAction.type === 'approve' && <CheckCheck className="h-4 w-4" />}
                {submitting ? 'Memproses...' : config.confirm}
              </button>
              <button
                onClick={closeAction}
                disabled={submitting}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="overflow-auto">
          {error && <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <table className="w-full min-w-[1300px] text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {['Tanggal', 'Kode Sesi', 'Item', 'Stok Sistem', 'Stok Fisik', 'Selisih', 'Nilai', 'Jurnal', 'Status', 'Petugas / Pemeriksa', 'Alasan', 'Aksi']
                  .map((label) => <th key={label} className="px-3 py-3 font-semibold">{label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const selisih = Number(row.selisih ?? 0);
                return (
                  <tr key={row.pubid || row.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatDate(row.tanggal_opname)}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-600">{row.kode_sesi || '-'}</td>
                    <td className="px-3 py-3 font-medium text-slate-900">{row.item_name}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                      {row.qty_sistem == null ? '-' : `${formatNumber(row.qty_sistem)} ${row.satuan || ''}`}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                      {row.qty_fisik == null ? '-' : `${formatNumber(row.qty_fisik)} ${row.satuan || ''}`}
                    </td>
                    <td className={`whitespace-nowrap px-3 py-3 font-semibold ${
                      row.selisih == null || Math.abs(selisih) < 0.001
                        ? 'text-slate-500'
                        : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}>
                      {row.selisih == null ? '-' : `${selisih > 0 ? '+' : ''}${formatNumber(selisih)} ${row.satuan || ''}`}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatRupiah(row.nilai_penyesuaian)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">
                      {row.sys_acc_journal_id ? (
                        <a
                          href={`/akuntansi/jurnal?ref=${row.sys_acc_journal_id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-sky-700 hover:underline"
                          title="Buka jurnal penyesuaian"
                        >
                          #{row.sys_acc_journal_id}
                        </a>
                      ) : (
                        <span className="text-amber-600">belum</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(row.status)}`}>
                        {statusLabel(row.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      <div>{row.petugas_name || row.created_by_name || '-'}</div>
                      <div className="text-slate-400">{row.pemeriksa_name ? `Pemeriksa: ${row.pemeriksa_name}` : 'Belum diverifikasi'}</div>
                    </td>
                    <td className="max-w-[220px] px-3 py-3 text-slate-600">{row.alasan || '-'}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <div className="flex items-center gap-1">
                        {row.status === 'COUNTING' && (
                          <button
                            onClick={() => openAction('verify', row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Verifikasi
                          </button>
                        )}
                        {row.status === 'VERIFIED' && (
                          <button
                            onClick={() => openAction('approve', row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCheck className="h-3.5 w-3.5" /> Setujui
                          </button>
                        )}
                        {row.status !== 'CANCELLED' && row.status !== 'LEGACY' && (
                          <button
                            onClick={() => openAction('cancel', row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Ban className="h-3.5 w-3.5" /> Batalkan
                          </button>
                        )}
                        {['CANCELLED', 'LEGACY'].includes(row.status) && (
                          <span className="text-xs text-slate-400">
                            {row.status === 'LEGACY' ? 'arsip (read-only)' : 'tidak ada aksi'}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && rows.length === 0 && (
                <tr><td colSpan="12" className="px-4 py-12 text-center text-slate-500">
                  {item ? `Belum ada riwayat opname untuk ${itemName}.` : 'Belum ada riwayat opname.'}
                </td></tr>
              )}
            </tbody>
          </table>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <RefreshCw className="h-4 w-4 animate-spin" /> Memuat riwayat...
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm">
          <span className="text-slate-500">Total {pagination.total || 0} sesi</span>
          <div className="flex items-center gap-2">
            <button disabled={loading || pagination.current_page <= 1} onClick={() => fetchHistory(pagination.current_page - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Sebelumnya</button>
            <span className="text-slate-600">{pagination.current_page || 1} / {pagination.last_page || 1}</span>
            <button disabled={loading || pagination.current_page >= pagination.last_page} onClick={() => fetchHistory(pagination.current_page + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">Berikutnya</button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default HistoryOpnameModal;

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCheck, ClipboardList, RefreshCw, ShieldCheck, X } from 'lucide-react';
import PersediaanHasilPotongService from '../../../../../services/persediaanHasilPotongService';

const formatKg = (val) => (val === null || val === undefined || val === ''
  ? '-'
  : `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(Number(val))} kg`);

const formatQty = (val, satuan) => {
  if (val === null || val === undefined || val === '') return '-';
  const num = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(Number(val));
  return satuan === 'ekor' ? `${num} ekor` : `${num} kg`;
};

const formatRupiah = (val) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(val) || 0);

const formatDate = (value) => (value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(`${String(value).slice(0, 10)}T00:00:00`))
  : '-');

const statusBadge = (status) => ({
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
  verify: { title: 'Verifikasi hasil hitung', confirm: 'Verifikasi', color: 'bg-sky-600 hover:bg-sky-700' },
  approve: { title: 'Setujui opname', confirm: 'Setujui & posting', color: 'bg-emerald-600 hover:bg-emerald-700' },
  cancel: { title: 'Batalkan opname', confirm: 'Ya, batalkan', color: 'bg-red-600 hover:bg-red-700' },
};

const OpnameHasilPotongHistoryModal = ({ isOpen, onClose, type = 'boning', item, onChanged }) => {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const isBoning = type === 'boning';
  const isKarkas = type === 'karkas';
  const isTernak = type === 'ternak';
  const isTernakKandang = type === 'ternak_kandang';
  const idItem = isTernakKandang
    ? (item?.id ?? undefined)
    : isTernak
      ? item?.id_klasifikasi_hewan
      : isKarkas
        ? item?.id_item_karkas
        : isBoning
          ? item?.id_item_potong
          : item?.id_item_kulit;
  const itemName = isTernakKandang
    ? (item ? `Kandang ${item.kode || item.id}` : 'Semua Kandang')
    : isTernak
    ? `Sapi ${item?.eartag || '-'}`
    : isKarkas
      ? (item?.item_name || '-')
      : isBoning
        ? (item?.name || item?.item_potong_name || '-')
        : (item?.item_kulit_name || '-');

  const fetchHistory = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');

    try {
      const result = await PersediaanHasilPotongService.opnameHistory(type, {
        page,
        per_page: 15,
        ...(idItem ? { id_item: idItem } : {}),
      });

      if (result.success) {
        setRows(result.data || []);
        setPagination(result.pagination || { current_page: 1, last_page: 1, total: 0 });
      } else {
        setError(result.message || 'Gagal memuat riwayat opname');
      }
    } finally {
      setLoading(false);
    }
  }, [type, idItem]);

  useEffect(() => {
    if (isOpen) fetchHistory();
  }, [isOpen, fetchHistory]);

  const openAction = (action, row) => {
    setPendingAction({ action, row });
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

    const { action, row } = pendingAction;
    const trimmed = reason.trim();

    if (action === 'cancel' && trimmed.length < 3) {
      setActionError('Alasan pembatalan wajib diisi (minimal 3 karakter).');
      return;
    }

    setSubmitting(true);
    setActionError('');

    try {
      const payload = { pid: row.pid };

      if (action === 'cancel') {
        payload.alasan = trimmed;
      }

      const result = action === 'verify'
        ? await PersediaanHasilPotongService.opnameVerify(type, payload)
        : action === 'approve'
          ? await PersediaanHasilPotongService.opnameApprove(type, payload)
          : await PersediaanHasilPotongService.opnameCancel(type, payload);

      if (result.success) {
        const journal = result.data?.sys_acc_journal_id;
        setSuccessMessage(
          action === 'verify'
            ? 'Hasil hitung diverifikasi. Lanjutkan “Setujui” untuk mengubah stok.'
            : action === 'approve'
              ? `Disetujui. Stok disesuaikan ${formatKg(row.selisih)}${journal ? ` · jurnal #${journal}` : ''}.`
              : 'Opname dibatalkan; stok & jurnal dikembalikan.'
        );
        setPendingAction(null);
        setReason('');
        await fetchHistory(pagination.current_page || 1);
        onChanged?.({ action, row, result });
        setTimeout(() => setSuccessMessage(''), 7000);
      } else {
        setActionError(result.message || 'Aksi gagal diproses');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const config = pendingAction ? ACTION_CONFIG[pendingAction.action] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><ClipboardList className="h-5 w-5" /></span>
            <div>
              <h2 className="font-semibold text-slate-900">Riwayat Opname {isTernak ? 'Ternak' : isKarkas ? 'Karkas' : isBoning ? 'Boning' : 'Kulit'}</h2>
              <p className="text-xs text-slate-500">{item ? `Item: ${itemName}` : 'Hitung fisik → verifikasi → setujui.'}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup riwayat"><X className="h-5 w-5" /></button>
        </header>

        {successMessage && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm text-emerald-800">{successMessage}</div>
        )}

        {pendingAction && config && (
          <div className="space-y-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <p className="text-sm font-semibold text-slate-900">
              {config.title} — {pendingAction.row.item_name}
              {pendingAction.row.kode_sesi ? ` (${pendingAction.row.kode_sesi})` : ''}
            </p>
            <p className="text-xs text-slate-600">
              {pendingAction.action === 'verify'
                ? 'Stok belum berubah pada langkah verifikasi.'
                : pendingAction.action === 'approve'
                  ? 'Stok akan disesuaikan, kartu stok dicatat, dan jurnal INVENTORY_ADJUSTMENT dibuat bila ada nilai.'
                  : 'Jika sudah disetujui, stok dibalik ke batch asal dan jurnal di-void.'}
            </p>
            {pendingAction.action === 'cancel' && (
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
                {pendingAction.action === 'cancel' && <Ban className="h-4 w-4" />}
                {pendingAction.action === 'verify' && <ShieldCheck className="h-4 w-4" />}
                {pendingAction.action === 'approve' && <CheckCheck className="h-4 w-4" />}
                {submitting ? 'Memproses...' : config.confirm}
              </button>
              <button onClick={closeAction} disabled={submitting} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50">
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="overflow-auto">
          {error && <div className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <table className="w-full min-w-[1200px] text-left text-sm">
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
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatQty(row.qty_sistem, row.satuan)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatQty(row.qty_fisik, row.satuan)}</td>
                    <td className={`whitespace-nowrap px-3 py-3 font-semibold ${
                      row.selisih == null || Math.abs(selisih) < 0.001
                        ? 'text-slate-500'
                        : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}>
                      {row.selisih == null ? '-' : `${selisih > 0 ? '+' : ''}${formatKg(selisih)}`}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700">{formatRupiah(row.nilai_penyesuaian)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">
                      {row.sys_acc_journal_id ? (
                        <a href={`/akuntansi/jurnal?ref=${row.sys_acc_journal_id}`} target="_blank" rel="noreferrer" className="font-semibold text-sky-700 hover:underline">
                          #{row.sys_acc_journal_id}
                        </a>
                      ) : <span className="text-amber-600">belum</span>}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge(row.status)}`}>{statusLabel(row.status)}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      <div>{row.petugas_name || row.created_by_name || '-'}</div>
                      <div className="text-slate-400">{row.pemeriksa_name ? `Pemeriksa: ${row.pemeriksa_name}` : 'Belum diverifikasi'}</div>
                    </td>
                    <td className="max-w-[220px] px-3 py-3 text-slate-600">{row.alasan || '-'}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <div className="flex items-center gap-1">
                        {row.status === 'COUNTING' && (
                          <button onClick={() => openAction('verify', row)} className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50">
                            <ShieldCheck className="h-3.5 w-3.5" /> Verifikasi
                          </button>
                        )}
                        {row.status === 'VERIFIED' && (
                          <button onClick={() => openAction('approve', row)} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                            <CheckCheck className="h-3.5 w-3.5" /> Setujui
                          </button>
                        )}
                        {row.status !== 'CANCELLED' && row.status !== 'LEGACY' && (
                          <button onClick={() => openAction('cancel', row)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">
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
                <tr>
                  <td colSpan="12" className="px-4 py-12 text-center text-slate-500">
                    {item ? `Belum ada riwayat opname untuk ${itemName}.` : 'Belum ada riwayat opname.'}
                  </td>
                </tr>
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

export default OpnameHasilPotongHistoryModal;

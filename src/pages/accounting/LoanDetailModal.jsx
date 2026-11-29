import { useCallback, useEffect, useState } from 'react';
import { X, Upload, FileText, RefreshCw } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency as fmt } from '../../utils/currency';

const STATUS_LABEL = { draft: 'Draft', submitted: 'Diajukan', approved: 'Aktif', paid: 'Lunas', void: 'Batal' };

export default function LoanDetailModal({ loanId, onClose, onChanged }) {
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const r = await accountingService.getLoan(loanId);
      setLoan(r?.data ?? null);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal memuat detail pinjaman.');
    } finally {
      setLoading(false);
    }
  }, [loanId]);

  useEffect(() => { load(); }, [load]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load({ silent: true });
      await onChanged?.();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Aksi gagal.');
    } finally {
      setBusy(false);
    }
  };

  const upload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    run(() => accountingService.uploadLoanDocument(loan.id, fd));
    event.target.value = '';
  };
  const openDocument = async () => {
    try {
      const r = await accountingService.getLoanDocumentUrl(loan.id);
      const url = r?.data?.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else setError('Dokumen belum tersedia.');
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal membuka dokumen.');
    }
  };

  if (loading) {
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 text-sm text-white">Memuat detail pinjaman...</div>;
  }

  if (!loan) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
        <div className="w-full max-w-md rounded-xl bg-white p-5">
          <div className="text-sm text-red-600">{error || 'Pinjaman tidak ditemukan.'}</div>
          <button type="button" onClick={onClose} className="mt-4 rounded-lg border px-4 py-2 text-sm">Tutup</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4">
      <div className="my-8 w-full max-w-5xl rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-semibold">
              {loan.kreditur}
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{STATUS_LABEL[loan.status] || loan.status}</span>
            </h2>
            <p className="text-xs text-slate-500">{loan.no_perjanjian || '-'} • {loan.jenis === 'cerukan' ? 'Cerukan Bank' : loan.jenis === 'pinjaman_panjang' ? 'Pinjaman Bank Jangka Panjang' : loan.jenis === 'utang_lain' ? 'Utang Lain-lain / Pemilik' : 'Pinjaman Bank Jangka Pendek'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={load} className="rounded p-1 text-slate-500 hover:bg-slate-100"><RefreshCw className="h-4 w-4" /></button>
            <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid gap-3 text-sm sm:grid-cols-4">
            <div><div className="text-xs text-slate-500">Pokok</div><div className="font-semibold">{fmt(loan.pokok)}</div></div>
            <div><div className="text-xs text-slate-500">Sisa Pokok</div><div className="font-semibold">{fmt(loan.outstanding_pokok)}</div></div>
            <div><div className="text-xs text-slate-500">Bunga / Tahun</div><div className="font-semibold">{Number(loan.bunga_persen || 0)}%</div></div>
            <div><div className="text-xs text-slate-500">Tenor</div><div className="font-semibold">{loan.tenor_bulan ? `${loan.tenor_bulan} bulan` : '-'}</div></div>
            <div><div className="text-xs text-slate-500">Tanggal Mulai</div><div>{loan.tanggal_mulai}</div></div>
            <div><div className="text-xs text-slate-500">Jatuh Tempo</div><div>{loan.tanggal_jatuh_tempo || '-'}</div></div>
            <div><div className="text-xs text-slate-500">COA Hutang</div><div>{loan.coa_hutang?.kode_akun || '-'} {loan.coa_hutang?.nama_akun || ''}</div></div>
            <div><div className="text-xs text-slate-500">COA Bank</div><div>{loan.coa_bank?.kode_akun || '-'} {loan.coa_bank?.nama_akun || ''}</div></div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-y border-slate-200 py-3">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <Upload className="h-4 w-4" /> Upload Dokumen
              <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={upload} disabled={busy} />
            </label>
            {loan.dokumen_path && (
              <button type="button" onClick={openDocument} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"><FileText className="h-4 w-4" /> {loan.dokumen_name || 'Dokumen'}</button>
            )}
            <span className="text-xs text-slate-500">Aksi status pinjaman tersedia di menu titik tiga pada daftar.</span>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Jadwal Angsuran</h3>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                  <tr><th className="p-2">Ke</th><th className="p-2">Jatuh Tempo</th><th className="p-2 text-right">Pokok</th><th className="p-2 text-right">Bunga</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Dibayar</th><th className="p-2">Status</th></tr>
                </thead>
                <tbody>
                  {loan.schedules?.length ? loan.schedules.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="p-2">{s.ke}</td>
                      <td className="p-2">{s.tanggal_jatuh_tempo}</td>
                      <td className="p-2 text-right">{fmt(s.pokok)}</td>
                      <td className="p-2 text-right">{fmt(s.bunga)}</td>
                      <td className="p-2 text-right">{fmt(s.total)}</td>
                      <td className="p-2 text-right">{fmt(Number(s.pokok_dibayar) + Number(s.bunga_dibayar))}</td>
                      <td className="p-2 capitalize">{s.status}</td>
                    </tr>
                  )) : <tr><td colSpan={7} className="p-4 text-center text-slate-400">Tidak ada jadwal (cerukan).</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Riwayat Pembayaran</h3>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                  <tr><th className="p-2">Tanggal</th><th className="p-2">Jenis</th><th className="p-2 text-right">Pokok</th><th className="p-2 text-right">Bunga</th><th className="p-2 text-right">Biaya</th><th className="p-2 text-right">Total</th><th className="p-2">Jurnal</th></tr>
                </thead>
                <tbody>
                  {loan.transactions?.length ? loan.transactions.map((t) => (
                    <tr key={t.id} className="border-t border-slate-100">
                      <td className="p-2">{t.tanggal}</td>
                      <td className="p-2 capitalize">{t.jenis?.replace('_', ' ')}</td>
                      <td className="p-2 text-right">{fmt(t.pokok)}</td>
                      <td className="p-2 text-right">{fmt(t.bunga)}</td>
                      <td className="p-2 text-right">{fmt(t.biaya)}</td>
                      <td className="p-2 text-right">{fmt(t.total)}</td>
                      <td className="p-2">{t.nomor_jurnal || '-'}</td>
                    </tr>
                  )) : <tr><td colSpan={7} className="p-4 text-center text-slate-400">Belum ada pembayaran.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

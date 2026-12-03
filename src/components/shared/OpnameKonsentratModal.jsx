import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Save, X } from 'lucide-react';

const formatQty = (val) => {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(num);
};

const KONDISI_OPTIONS = [
  { value: 'baik', label: 'Baik' },
  { value: 'rusak', label: 'Rusak' },
  { value: 'hilang', label: 'Hilang' },
];

/**
 * P2-2 — Modal hitung fisik konsentrat (HO & RPH).
 * Sesi dibuat berstatus COUNTING; stok berubah hanya setelah verifikasi & persetujuan.
 */
const OpnameKonsentratModal = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Hitung Fisik Konsentrat',
  itemName = '-',
  qtySistem = 0,
  satuan = 'kg',
  onSubmit,
}) => {
  const [qtyFisik, setQtyFisik] = useState('');
  const [kondisi, setKondisi] = useState('baik');
  const [tanggalOpname, setTanggalOpname] = useState(new Date().toISOString().split('T')[0]);
  const [alasan, setAlasan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const sistem = Number(qtySistem ?? 0);

  const selisih = useMemo(() => {
    const qty = parseFloat(qtyFisik);
    if (!Number.isFinite(qty)) return null;
    return Math.round((qty - sistem) * 1000) / 1000;
  }, [qtyFisik, sistem]);

  useEffect(() => {
    if (!isOpen) return;

    setQtyFisik('');
    setKondisi('baik');
    setTanggalOpname(new Date().toISOString().split('T')[0]);
    setAlasan('');
    setError(null);
    setSuccess(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const qty = parseFloat(qtyFisik);

    if (!Number.isFinite(qty) || qty < 0) {
      setError('Berat fisik wajib diisi dan tidak boleh negatif.');
      return;
    }
    if (!tanggalOpname) {
      setError('Tanggal opname wajib diisi.');
      return;
    }
    if (!alasan.trim() || alasan.trim().length < 3) {
      setError('Alasan opname wajib diisi (minimal 3 karakter).');
      return;
    }

    setLoading(true);

    try {
      const result = await onSubmit?.({
        qty_fisik: qty,
        kondisi,
        satuan,
        tanggal_opname: tanggalOpname,
        alasan: alasan.trim(),
      });

      if (result?.success) {
        setSuccess(result.data || {});
        onSuccess?.(result.message || 'Sesi opname dibuat (COUNTING). Lanjutkan verifikasi lalu setujui di Riwayat Opname.');
        setTimeout(() => {
          onClose();
          setSuccess(null);
        }, 1600);
      } else {
        setError(result?.message || 'Gagal menyimpan sesi opname');
      }
    } catch (err) {
      setError(err?.message || 'Terjadi kesalahan sistem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><ClipboardCheck className="h-5 w-5" /></span>
            <div>
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              <p className="text-xs text-slate-500">Isi berat hasil hitung. Stok berubah setelah verifikasi & persetujuan.</p>
            </div>
          </div>
          <button onClick={onClose} disabled={loading} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 disabled:opacity-50" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-4 overflow-y-auto p-5">
          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <p className="font-semibold">Sesi opname dibuat (COUNTING)</p>
              <p className="text-xs">
                {success.kode_sesi ? `Kode: ${success.kode_sesi} · ` : ''}
                Sistem {formatQty(success.qty_sistem)} {satuan} → Fisik {formatQty(success.qty_fisik)} {satuan}
              </p>
            </div>
          )}

          {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Item</p>
            <p className="text-sm font-semibold text-slate-900">{itemName}</p>
            <p className="mt-1 text-xs text-slate-600">
              Stok sistem: <span className="font-semibold">{formatQty(sistem)} {satuan}</span>
            </p>
          </div>

          <div>
            <label htmlFor="qty-fisik-konsentrat" className="mb-1 block text-sm font-medium text-slate-700">
              Berat fisik hasil hitung ({satuan}) <span className="text-red-500">*</span>
            </label>
            <input
              id="qty-fisik-konsentrat"
              type="number"
              min="0"
              step="0.001"
              value={qtyFisik}
              onChange={(e) => setQtyFisik(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              placeholder="0"
              disabled={loading}
              required
            />
            {selisih !== null && (
              <p className={`mt-1 text-xs font-medium ${
                Math.abs(selisih) < 0.001 ? 'text-slate-500' : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
              }`}>
                Selisih: {selisih > 0 ? '+' : ''}{formatQty(selisih)} {satuan}
                {Math.abs(selisih) < 0.001 && ' (sesuai sistem)'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kondisi-konsentrat" className="mb-1 block text-sm font-medium text-slate-700">Kondisi</label>
              <select
                id="kondisi-konsentrat"
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                disabled={loading}
              >
                {KONDISI_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tanggal-opname-konsentrat" className="mb-1 block text-sm font-medium text-slate-700">
                Tanggal opname <span className="text-red-500">*</span>
              </label>
              <input
                id="tanggal-opname-konsentrat"
                type="date"
                value={tanggalOpname}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setTanggalOpname(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="alasan-opname-konsentrat" className="mb-1 block text-sm font-medium text-slate-700">
              Alasan opname <span className="text-red-500">*</span>
            </label>
            <textarea
              id="alasan-opname-konsentrat"
              rows={3}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Contoh: selisih timbangan, kemasan rusak, atau hasil hitung ulang gudang."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              disabled={loading}
              required
            />
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" onClick={onClose} disabled={loading} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Batal
            </button>
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {loading ? <CheckCircle2 className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />}
              {loading ? 'Menyimpan...' : 'Simpan Sesi Opname'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};

export default OpnameKonsentratModal;

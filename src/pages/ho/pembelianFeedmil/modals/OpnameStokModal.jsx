import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Save, X } from 'lucide-react';
import OpnameStokService from '../../../../services/opnameStokService';

const formatNumber = (value) => new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 3,
}).format(Number(value) || 0);

const formatRupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);

const KONDISI_OPTIONS = [
  { value: 'baik', label: 'Baik' },
  { value: 'rusak', label: 'Rusak' },
  { value: 'hilang', label: 'Hilang' },
];

/**
 * P1 — Opname berbasis HITUNG FISIK (bukan input selisih).
 *
 * Menyimpan sesi berstatus COUNTING; stok & jurnal baru berubah setelah
 * diverifikasi lalu disetujui di Riwayat Opname.
 */
const OpnameStokModal = ({ isOpen, onClose, onSaved, tipeStok, selectedItem }) => {
  const [qtyFisik, setQtyFisik] = useState('');
  const [kondisi, setKondisi] = useState('baik');
  const [satuan, setSatuan] = useState(tipeStok === 'FEEDMIL' ? 'kg' : 'pcs');
  const [tanggalOpname, setTanggalOpname] = useState(new Date().toISOString().split('T')[0]);
  const [alasan, setAlasan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  const currentStock = Number(selectedItem?.jumlah ?? 0);
  const itemName = selectedItem?.NAME || selectedItem?.name || selectedItem?.item_name || '-';
  const hargaSatuan = Number(selectedItem?.harga_beli ?? 0);

  const selisih = useMemo(() => {
    const qty = parseFloat(qtyFisik);
    if (!Number.isFinite(qty)) return null;
    return Math.round((qty - currentStock) * 1000) / 1000;
  }, [qtyFisik, currentStock]);

  const nilai = selisih == null ? 0 : Math.abs(selisih) * hargaSatuan;

  useEffect(() => {
    if (!isOpen || !selectedItem) return;

    setQtyFisik('');
    setKondisi('baik');
    setSatuan(tipeStok === 'FEEDMIL' ? 'kg' : 'pcs');
    setTanggalOpname(new Date().toISOString().split('T')[0]);
    setAlasan('');
    setError(null);
    setSuccess(null);
    setIdempotencyKey(`opname-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  }, [isOpen, selectedItem, tipeStok]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const qty = parseFloat(qtyFisik);

    if (!Number.isFinite(qty) || qty < 0) {
      setError('Stok fisik wajib diisi dan tidak boleh negatif.');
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

    const idItem = selectedItem?.id_item || selectedItem?.ID_ITEM || selectedItem?.id;
    const idSatuan = selectedItem?.id_satuan;

    if (!idItem && !idSatuan) {
      setError(`Data item ${tipeStok === 'FEEDMIL' ? 'Feedmil' : 'OVK'} tidak memiliki ID yang valid.`);
      return;
    }

    const payload = {
      id_item: Number(idItem || idSatuan),
      item_name: itemName,
      qty_fisik: qty,
      kondisi,
      satuan,
      tanggal_opname: tanggalOpname,
      alasan: alasan.trim(),
    };

    if (idSatuan) {
      payload.id_satuan = Number(idSatuan);
    }

    setLoading(true);

    try {
      const requestOptions = { headers: { 'X-Idempotency-Key': idempotencyKey } };
      const response = tipeStok === 'FEEDMIL'
        ? await OpnameStokService.storeFeedmil(payload, requestOptions)
        : await OpnameStokService.storeOvk(payload, requestOptions);

      if (response?.status === 'ok') {
        setSuccess(response.data || {});
        await onSaved?.();
        setTimeout(() => {
          onClose();
          setSuccess(null);
        }, 2000);
      } else {
        setError(response?.message || 'Gagal menyimpan sesi opname');
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Gagal menyimpan sesi opname');
    } finally {
      setLoading(false);
    }
  };

  const selisihLabel = () => {
    if (selisih == null) return '-';
    if (Math.abs(selisih) < 0.001) return 'Sesuai (0)';
    return selisih > 0 ? `Lebih +${formatNumber(selisih)}` : `Kurang ${formatNumber(selisih)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><ClipboardCheck className="h-5 w-5" /></span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Hitung Fisik {tipeStok === 'FEEDMIL' ? 'Feedmil' : 'OVK'}</h2>
              <p className="text-xs text-slate-500">Isi stok hasil hitung. Stok berubah setelah verifikasi & persetujuan.</p>
            </div>
          </div>
          <button onClick={onClose} disabled={loading} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 disabled:opacity-50" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-4 overflow-y-auto p-5">
          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> Sesi opname tersimpan
              </p>
              <p className="mt-1">
                Kode sesi <strong>{success.kode_sesi || '-'}</strong> · status <strong>{success.status || 'COUNTING'}</strong>.
                Lanjutkan <strong>Verifikasi</strong> lalu <strong>Setujui</strong> di Riwayat Opname.
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Item</label>
            <input
              type="text"
              value={itemName}
              disabled
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600"
            />
          </div>

          <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Stok sistem (snapshot)</span>
              <span className="font-semibold text-slate-900">{formatNumber(currentStock)} {satuan}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Selisih</span>
              <span className={`font-semibold ${
                selisih == null || Math.abs(selisih) < 0.001
                  ? 'text-slate-500'
                  : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
              }`}>{selisihLabel()}</span>
            </div>
            {hargaSatuan > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Estimasi nilai selisih</span>
                <span className="font-semibold text-slate-900">{formatRupiah(nilai)}</span>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Stok fisik hasil hitung <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.001"
                min="0"
                required
                value={qtyFisik}
                onChange={(e) => setQtyFisik(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-14 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Contoh: 9170"
              />
              <span className="absolute right-3 top-2 text-xs font-semibold text-slate-400">{satuan}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Satuan</label>
              <input
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kondisi</label>
              <select
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {KONDISI_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal opname <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              max={new Date().toISOString().split('T')[0]}
              value={tanggalOpname}
              onChange={(e) => setTanggalOpname(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Alasan / keterangan <span className="text-red-500">*</span>
            </label>
            <textarea
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              rows={3}
              required
              minLength={3}
              placeholder="Contoh: stock opname bulanan, selisih timbang, produk rusak"
              className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-lg border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? 'Menyimpan...' : (<><Save className="h-4 w-4" /> Simpan Sesi Opname</>)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OpnameStokModal;

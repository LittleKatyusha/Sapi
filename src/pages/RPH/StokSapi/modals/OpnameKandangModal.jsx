import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Save, X } from 'lucide-react';
import SearchableSelect from '../../../../components/shared/SearchableSelect';
import StokSapiService from '../../../../services/stokSapiService';

const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatEkor = (val) => `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(Number(val) || 0)} ekor`;

/**
 * P3.2 — Opname ekor per kandang.
 *
 * Selisih negatif menandai sapi tertua sebagai mati/hilang saat disetujui.
 * Selisih positif ditolak karena opname tidak boleh membuat sapi baru.
 */
const OpnameKandangModal = ({ isOpen, onClose, onSuccess }) => {
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [kandangOptions, setKandangOptions] = useState([]);
  const [sebabOptions, setSebabOptions] = useState([]);
  const [idKandang, setIdKandang] = useState(null);
  const [qtyFisik, setQtyFisik] = useState('');
  const [kondisi, setKondisi] = useState('mati');
  const [idSebab, setIdSebab] = useState(null);
  const [tanggalOpname, setTanggalOpname] = useState(getToday());
  const [alasan, setAlasan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const loadOptions = useCallback(async () => {
    setLoadingOptions(true);
    setError(null);

    try {
      const result = await StokSapiService.getOpnameKandangOptions();

      if (result.success) {
        const kandang = result.data?.kandang || [];
        const sebab = result.data?.sebab_kematian || [];
        setKandangOptions(kandang.map((k) => ({ value: k.id, label: k.label, meta: k })));
        setSebabOptions(sebab.map((s) => ({ value: s.id, label: s.label })));
      } else {
        setError(result.message || 'Gagal memuat opsi kandang');
      }
    } finally {
      setLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    setIdKandang(null);
    setQtyFisik('');
    setKondisi('mati');
    setIdSebab(null);
    setTanggalOpname(getToday());
    setAlasan('');
    setError(null);
    setSuccess(null);
    loadOptions();
  }, [isOpen, loadOptions]);

  const selectedKandang = useMemo(
    () => kandangOptions.find((option) => option.value === idKandang)?.meta || null,
    [kandangOptions, idKandang]
  );

  const qtySistem = Number(selectedKandang?.sistem ?? 0);

  const selisih = useMemo(() => {
    const qty = parseFloat(qtyFisik);
    if (!Number.isFinite(qty)) return null;
    return Math.round((qty - qtySistem) * 1000) / 1000;
  }, [qtyFisik, qtySistem]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    const qty = parseFloat(qtyFisik);

    if (!idKandang) {
      setError('Kandang wajib dipilih.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      setError('Jumlah fisik ekor wajib diisi dan tidak boleh negatif.');
      return;
    }
    if (selisih != null && selisih > 0.001) {
      setError('Selisih ekor positif tidak dapat diproses: opname tidak boleh membuat sapi baru.');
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
      const result = await StokSapiService.storeOpnameKandang({
        id_kandang: Number(idKandang),
        qty_fisik: qty,
        kondisi,
        id_sebab_kematian: idSebab ? Number(idSebab) : null,
        tanggal_opname: tanggalOpname,
        alasan: alasan.trim(),
      });

      if (result.success) {
        setSuccess(result.data || {});
        onSuccess?.('Sesi opname kandang dibuat (COUNTING). Lanjutkan verifikasi lalu setujui di Riwayat Opname Kandang.');
        setTimeout(() => {
          onClose();
          setSuccess(null);
        }, 1800);
      } else {
        setError(result.message || 'Gagal menyimpan sesi opname kandang');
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
              <h2 className="text-base font-bold text-slate-900">Hitung Fisik Ekor per Kandang</h2>
              <p className="text-xs text-slate-500">Selisih minus menandai sapi mati/hilang setelah verifikasi &amp; persetujuan.</p>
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
                Lanjutkan Verifikasi lalu Setujui di Riwayat Opname Kandang.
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
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kandang <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              options={kandangOptions}
              value={idKandang}
              onChange={setIdKandang}
              placeholder={loadingOptions ? 'Memuat...' : 'Pilih kandang'}
              isLoading={loadingOptions}
              isDisabled={loadingOptions || loading}
            />
          </div>

          <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Stok sistem (snapshot)</span>
              <span className="font-semibold text-slate-900">{formatEkor(qtySistem)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Selisih</span>
              <span className={`font-semibold ${
                selisih == null || Math.abs(selisih) < 0.001
                  ? 'text-slate-500'
                  : selisih > 0 ? 'text-emerald-700' : 'text-red-600'
              }`}>
                {selisih == null ? '-' : `${selisih > 0 ? '+' : ''}${formatEkor(selisih)}`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Fisik ekor <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={qtyFisik}
                  onChange={(e) => setQtyFisik(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-14 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="Contoh: 12"
                />
                <span className="absolute right-3 top-2 text-xs font-semibold text-slate-400">ekor</span>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kondisi</label>
              <select value={kondisi} onChange={(e) => setKondisi(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="mati">Mati</option>
                <option value="hilang">Hilang</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Sebab kematian</label>
            <SearchableSelect
              options={sebabOptions}
              value={idSebab}
              onChange={setIdSebab}
              placeholder={loadingOptions ? 'Memuat...' : 'Pilih sebab kematian'}
              isLoading={loadingOptions}
              isDisabled={loadingOptions || loading}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal opname <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              max={getToday()}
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
              placeholder="Contoh: sapi mati ditemukan saat pengecekan kandang"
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

export default OpnameKandangModal;
